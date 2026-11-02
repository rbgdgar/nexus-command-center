import tempfile
import unittest
from pathlib import Path

import httpx
from starlette.applications import Starlette

from backend.main import SinglePageAppFiles


class SinglePageAppFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        (root / "index.html").write_text("<html>shell</html>", encoding="utf-8")
        (root / "manifest.webmanifest").write_text("{}", encoding="utf-8")
        app = Starlette()
        app.mount("/", SinglePageAppFiles(directory=root, html=True))
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="https://testserver"
        )

    async def asyncTearDown(self):
        await self.client.aclose()
        self.temp.cleanup()

    async def test_client_routes_fall_back_to_the_shell(self):
        for path in ("/", "/memory", "/operations/", "/agents"):
            with self.subTest(path=path):
                response = await self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertIn("shell", response.text)

    async def test_assets_and_api_paths_still_404(self):
        self.assertEqual((await self.client.get("/manifest.webmanifest")).status_code, 200)
        for path in ("/missing.js", "/api/unknown", "/assets/app.css"):
            with self.subTest(path=path):
                self.assertEqual((await self.client.get(path)).status_code, 404)


if __name__ == "__main__":
    unittest.main()
