"""Pluggable Multimodal LLM Adapter (Gemini native video/image/audio + OpenAI-compatible)."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

import httpx

PROJECT_ROOT = Path(__file__).resolve().parents[2]


def _load_dotenv() -> None:
    env_file = PROJECT_ROOT / ".env"
    if not env_file.exists():
        return
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


class MultimodalLLMAdapter:
    def __init__(self) -> None:
        _load_dotenv()
        self.gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
        self.gemini_model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash").strip()
        self.openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
        self.openai_base = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        self.openai_model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini").strip()
        self.last_error: str | None = None

    @property
    def ai_mode(self) -> str:
        if self.gemini_key:
            return f"gemini_live ({self.gemini_model})"
        if self.openai_key:
            return f"openai_live ({self.openai_model})"
        return "grounded_local"

    @property
    def is_live(self) -> bool:
        return bool(self.gemini_key or self.openai_key)

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        media_base64: str | None = None,
        media_mime_type: str | None = None,
        timeout_seconds: float = 60.0,
    ) -> dict[str, Any] | None:
        self.last_error = None
        if not self.is_live:
            return None
        try:
            if self.gemini_key:
                return self._call_gemini(
                    system_prompt, user_prompt, media_base64, media_mime_type, timeout_seconds
                )
            if self.openai_key:
                return self._call_openai(
                    system_prompt, user_prompt, media_base64, media_mime_type, timeout_seconds
                )
        except Exception as exc:
            self.last_error = str(exc)
            return None
        return None

    def _call_gemini(
        self,
        system_prompt: str,
        user_prompt: str,
        media_base64: str | None,
        media_mime_type: str | None,
        timeout_seconds: float,
    ) -> dict[str, Any]:
        parts: list[dict[str, Any]] = [{"text": user_prompt}]
        if media_base64 and media_mime_type:
            clean_b64 = media_base64.split(",", 1)[-1]
            parts.append({"inline_data": {"mime_type": media_mime_type, "data": clean_b64}})
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
        }
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.gemini_model}:generateContent?key={self.gemini_key}"
        )
        with httpx.Client(timeout=timeout_seconds) as client:
            resp = client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(text)

    def _call_openai(
        self,
        system_prompt: str,
        user_prompt: str,
        media_base64: str | None,
        media_mime_type: str | None,
        timeout_seconds: float,
    ) -> dict[str, Any]:
        content: list[dict[str, Any]] = [{"type": "text", "text": user_prompt}]
        if media_base64 and media_mime_type and media_mime_type.startswith("image/"):
            data_url = (
                media_base64 if media_base64.startswith("data:") else f"data:{media_mime_type};base64,{media_base64}"
            )
            content.append({"type": "image_url", "image_url": {"url": data_url}})
        payload = {
            "model": self.openai_model,
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": content},
            ],
        }
        headers = {"Authorization": f"Bearer {self.openai_key}"}
        with httpx.Client(timeout=timeout_seconds) as client:
            resp = client.post(f"{self.openai_base}/chat/completions", json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
        text = data["choices"][0]["message"]["content"]
        return json.loads(text)
