"""Minimal OpenAI-compatible server for AirLLM (layer-wise large-model inference).

Run it on a machine with an NVIDIA (CUDA) or Apple Silicon GPU, then point NEXUS at
it with NEXUS_AIRLLM_BASE_URL. Only GET /v1/models and POST /v1/chat/completions are
served. It binds to 127.0.0.1 by default; binding any other address requires a
bearer token. Install the heavy dependencies only on the GPU machine:

    pip install -r requirements-airllm.txt
    python scripts/nexus_airllm_server.py --model <huggingface-model-id>
"""

from __future__ import annotations

import argparse
import hmac
import json
import os
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


LOOPBACK = {"127.0.0.1", "::1", "localhost"}
MAX_BODY_BYTES = 1_000_000
MAX_NEW_TOKENS = 1024


class AirLLMGenerator:
    """Loads one AirLLM model and turns chat messages into a completion."""

    def __init__(self, model_id: str, compression: str | None = None):
        from airllm import AutoModel  # imported lazily: heavy, GPU-only dependency

        kwargs = {"compression": compression} if compression else {}
        self.model = AutoModel.from_pretrained(model_id, **kwargs)
        self.model_id = model_id

    def _prompt(self, messages: list[dict]) -> str:
        tokenizer = self.model.tokenizer
        if getattr(tokenizer, "chat_template", None):
            return tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        lines = [f"{item['role']}: {item['content']}" for item in messages]
        return "\n".join(lines) + "\nassistant:"

    def __call__(self, messages: list[dict], max_tokens: int) -> tuple[str, int, int]:
        import torch

        tokens = self.model.tokenizer(
            [self._prompt(messages)], return_tensors="pt", return_attention_mask=False,
            truncation=True, max_length=4096, padding=False,
        )
        input_ids = tokens["input_ids"]
        if torch.cuda.is_available():
            input_ids = input_ids.cuda()
        output = self.model.generate(
            input_ids, max_new_tokens=max_tokens, use_cache=True, return_dict_in_generate=True,
        )
        new_tokens = output.sequences[0][input_ids.shape[1]:]
        text = self.model.tokenizer.decode(new_tokens, skip_special_tokens=True)
        return text.strip(), int(input_ids.shape[1]), int(len(new_tokens))


def _text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(part.get("text", "") for part in content if isinstance(part, dict))
    return ""


def make_handler(model_id: str, generate, token: str | None):
    lock = threading.Lock()  # one generation at a time; AirLLM streams weights from disk

    class Handler(BaseHTTPRequestHandler):
        server_version = "NEXUS-AirLLM/1"

        def log_message(self, format, *args):  # keep prompts out of logs
            return

        def _send(self, status: int, payload, content_type="application/json"):
            body = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _authorized(self) -> bool:
            if not token:
                return True
            scheme, _, supplied = self.headers.get("Authorization", "").partition(" ")
            return scheme.lower() == "bearer" and hmac.compare_digest(supplied.encode(), token.encode())

        def do_GET(self):
            if not self._authorized():
                return self._send(401, {"error": {"message": "Unauthorized"}})
            if self.path.rstrip("/") == "/v1/models":
                return self._send(200, {"object": "list", "data": [
                    {"id": model_id, "object": "model", "owned_by": "airllm"},
                ]})
            return self._send(404, {"error": {"message": "Not found"}})

        def do_POST(self):
            if not self._authorized():
                return self._send(401, {"error": {"message": "Unauthorized"}})
            if self.path.rstrip("/") != "/v1/chat/completions":
                return self._send(404, {"error": {"message": "Not found"}})
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = 0
            if length <= 0 or length > MAX_BODY_BYTES:
                return self._send(413, {"error": {"message": "Request body missing or too large"}})
            try:
                request = json.loads(self.rfile.read(length))
                messages = [
                    {"role": item["role"], "content": _text(item.get("content"))}
                    for item in request.get("messages", [])
                    if isinstance(item, dict) and item.get("role") in {"system", "user", "assistant"}
                ]
                max_tokens = max(1, min(int(request.get("max_tokens") or 512), MAX_NEW_TOKENS))
            except (ValueError, TypeError, AttributeError):
                return self._send(400, {"error": {"message": "Invalid JSON request"}})
            if not messages:
                return self._send(400, {"error": {"message": "At least one message is required"}})
            with lock:
                text, prompt_tokens, completion_tokens = generate(messages, max_tokens)
            completion_id = f"chatcmpl-{uuid.uuid4().hex}"
            created = int(time.time())
            usage = {
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "total_tokens": prompt_tokens + completion_tokens,
            }
            if request.get("stream"):
                chunks = [
                    {"id": completion_id, "object": "chat.completion.chunk", "created": created,
                     "model": model_id, "choices": [{"index": 0, "delta": {"role": "assistant", "content": text}}]},
                    {"id": completion_id, "object": "chat.completion.chunk", "created": created,
                     "model": model_id, "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}],
                     "usage": usage},
                ]
                body = "".join(f"data: {json.dumps(chunk)}\n\n" for chunk in chunks) + "data: [DONE]\n\n"
                return self._send(200, body.encode(), "text/event-stream")
            return self._send(200, {
                "id": completion_id, "object": "chat.completion", "created": created, "model": model_id,
                "choices": [{"index": 0, "finish_reason": "stop",
                             "message": {"role": "assistant", "content": text}}],
                "usage": usage,
            })

    return Handler


def build_server(host: str, port: int, model_id: str, generate, token: str | None):
    if host not in LOOPBACK and not token:
        raise SystemExit("Refusing to listen beyond loopback without NEXUS_AIRLLM_TOKEN")
    return ThreadingHTTPServer((host, port), make_handler(model_id, generate, token))


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--model", required=True, help="Hugging Face model id or local path")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--compression", choices=["4bit", "8bit"], default=None)
    args = parser.parse_args()
    token = os.environ.get("NEXUS_AIRLLM_TOKEN") or None
    generator = AirLLMGenerator(args.model, args.compression)
    server = build_server(args.host, args.port, args.model, generator, token)
    print(f"AirLLM serving {args.model} at http://{args.host}:{args.port}/v1")
    server.serve_forever()


if __name__ == "__main__":
    main()
