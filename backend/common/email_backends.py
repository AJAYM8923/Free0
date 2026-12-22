"""HTTPS-based Django email backends for hosts that block outbound SMTP (e.g., Render Free).

Uses Python's stdlib urllib.request (port 443) with zero extra SDK dependencies.
Never logs API keys or recipient email addresses.
"""
import json
import logging
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)

EMAIL_API_TIMEOUT_SECONDS = 15


def _parse_sender(from_email: str) -> tuple[str, str]:
    """Parse 'Display Name <addr@example.com>' into (name, email)."""
    raw = (from_email or "").strip()
    if "<" in raw and ">" in raw:
        name_part, rest = raw.split("<", 1)
        email_part = rest.split(">", 1)[0].strip()
        return name_part.strip().strip('"'), email_part
    return "Free0", raw


class BrevoHTTPSBackend(BaseEmailBackend):
    """Send transactional email via Brevo's HTTPS REST API (300/day free tier)."""

    API_URL = "https://api.brevo.com/v3/smtp/email"

    def send_messages(self, email_messages) -> int:
        api_key = getattr(settings, "BREVO_API_KEY", "")
        if not api_key:
            if not self.fail_silently:
                raise RuntimeError("BREVO_API_KEY is not configured.")
            logger.error("BrevoHTTPSBackend skipped send: missing BREVO_API_KEY.")
            return 0

        sent_count = 0
        for message in email_messages:
            sender_name, sender_email = _parse_sender(
                message.from_email or settings.DEFAULT_FROM_EMAIL
            )
            payload = {
                "sender": {"name": sender_name or "Free0", "email": sender_email},
                "to": [{"email": addr} for addr in message.to],
                "subject": message.subject,
                "textContent": message.body,
            }
            req = Request(
                self.API_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "api-key": api_key,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                method="POST",
            )
            try:
                with urlopen(req, timeout=EMAIL_API_TIMEOUT_SECONDS) as resp:
                    if 200 <= resp.status < 300:
                        sent_count += 1
                    else:
                        raise RuntimeError(f"Brevo API returned HTTP {resp.status}.")
            except (HTTPError, URLError, OSError, RuntimeError) as exc:
                logger.error("Brevo email delivery failed (%s).", exc.__class__.__name__)
                if not self.fail_silently:
                    raise
        return sent_count


class ResendHTTPSBackend(BaseEmailBackend):
    """Send transactional email via Resend's HTTPS REST API (requires verified domain)."""

    API_URL = "https://api.resend.com/emails"

    def send_messages(self, email_messages) -> int:
        api_key = getattr(settings, "RESEND_API_KEY", "")
        if not api_key:
            if not self.fail_silently:
                raise RuntimeError("RESEND_API_KEY is not configured.")
            logger.error("ResendHTTPSBackend skipped send: missing RESEND_API_KEY.")
            return 0

        sent_count = 0
        for message in email_messages:
            payload = {
                "from": message.from_email or settings.DEFAULT_FROM_EMAIL,
                "to": list(message.to),
                "subject": message.subject,
                "text": message.body,
            }
            req = Request(
                self.API_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                method="POST",
            )
            try:
                with urlopen(req, timeout=EMAIL_API_TIMEOUT_SECONDS) as resp:
                    if 200 <= resp.status < 300:
                        sent_count += 1
                    else:
                        raise RuntimeError(f"Resend API returned HTTP {resp.status}.")
            except (HTTPError, URLError, OSError, RuntimeError) as exc:
                logger.error("Resend email delivery failed (%s).", exc.__class__.__name__)
                if not self.fail_silently:
                    raise
        return sent_count
