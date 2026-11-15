"""Fictional sample data for the read-only public demo (NEXUS_DEMO_MODE).

The demo rejects every write, so without sample data a visitor would see an
empty product. Seeding runs once, on an empty database, and only in demo mode.
Everything goes through the same stores and the approval manager the real app
uses, so the demo shows genuine records rather than mocked screens.
"""
from __future__ import annotations

from backend.app.core.logging import log_event
from backend.app.memory.long_term import remember_fact
from backend.app.memory.store import add_message, create_conversation, list_conversations

DEMO_CONVERSATIONS = [
    (
        "How approvals work",
        "What happens before NEXUS writes a file or sends a message?",
        "Read-only work runs on its own. Anything that writes, sends or runs with privileges stops and waits "
        "in the sign-off queue until you approve it. Destructive actions are blocked outright and never run.",
    ),
    (
        "What the Briefing shows",
        "What should I look at first when I open NEXUS?",
        "The Briefing shows four figures: actions waiting for your sign-off, runs that finished cleanly since "
        "your last visit, anything that failed or was blocked, and this month's spend against the cap.",
    ),
    (
        "Local-first architecture",
        "Which parts stay under my control?",
        "Local inference, the approved project folder, the paired runner's allow-list, your provider keys and "
        "the final decision on every action all stay with you.",
    ),
]

DEMO_MEMORIES = [
    ("reply_style", "Keep answers short and lead with the outcome.", "preference"),
    ("staging_environment", "The staging environment is called harbor.", "environment"),
    ("release_rule", "One milestone per commit, validated before it is pushed.", "project"),
]

DEMO_AUTOMATIONS = [
    ("Hourly system health", "Checks CPU, memory and disk on the host.", "interval:3600", "system_health"),
    ("Daily project index check", "Reports whether the approved project is indexed.", "interval:86400", "project_health"),
]


def _step(label: str, action) -> None:
    """Run one seeding step; a failure is logged and never stops the app from starting."""
    try:
        action()
    except Exception as error:  # demo data is best-effort
        log_event("demo_seed_skipped", step=label, error=str(error))


def seed_demo_data(settings, approval_manager, task_scheduler) -> bool:
    """Seed sample records. Returns True when seeding ran."""
    if not settings.demo_mode:
        return False
    if list_conversations(limit=1, include_archived=True, include_deleted=True):
        return False

    def conversations():
        for title, question, answer in DEMO_CONVERSATIONS:
            conversation_id = create_conversation(title)
            add_message(conversation_id, "user", question)
            add_message(conversation_id, "assistant", answer)

    def memories():
        for key, content, category in DEMO_MEMORIES:
            remember_fact(key, content, category=category, source="demo")

    def activity():
        # Read-only tools run and leave real audit records.
        for tool in ("get_system_info", "get_cpu_usage", "get_memory_usage", "get_disk_usage"):
            _step(tool, lambda tool=tool: approval_manager.execute_or_request(tool, {}))
        # A destructive request is recorded as blocked and never runs.
        approval_manager.execute_or_request("destroy_terraform", {})

    def automations():
        created = [
            task_scheduler.create(name, description, schedule, "NEXUS", job_type)
            for name, description, schedule, job_type in DEMO_AUTOMATIONS
        ]
        task_scheduler.run(created[0]["id"])

    def approvals():
        # Two requests stay pending so the sign-off queue is not empty.
        approval_manager.request("index_project", {})
        approval_manager.request(
            "remember_fact",
            {"key": "invoice_terms", "content": "Invoices are due 14 days after delivery.", "category": "fact"},
        )

    for label, action in (
        ("conversations", conversations), ("memories", memories), ("activity", activity),
        ("automations", automations), ("approvals", approvals),
    ):
        _step(label, action)
    log_event("demo_seeded")
    return True
