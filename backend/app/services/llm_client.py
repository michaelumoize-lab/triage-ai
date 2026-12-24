# backend/app/services/llm_client.py
import json
import logging
import os
import re
from typing import Any, Dict, Optional

from dotenv import load_dotenv
from groq import AsyncGroq

load_dotenv()

logger = logging.getLogger(__name__)


class LLMClient:
    def __init__(self) -> None:
        self._client: Optional[AsyncGroq] = None
        self.model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    def _get_client(self) -> AsyncGroq:
        if self._client is None:
            api_key = os.getenv("GROQ_API_KEY")
            if not api_key:
                raise RuntimeError("GROQ_API_KEY environment variable is not set")
            self._client = AsyncGroq(api_key=api_key)
        return self._client

    async def generate_disease_explanation(self, disease_name: str) -> Dict[str, Any]:
        prompt = f"""
You are a medical reference assistant. Provide a clinical summary for the disease "{disease_name}".

Return ONLY valid JSON with these exact keys:
{{
    "description": "A 2-3 sentence explanation covering pathophysiology, typical presentation, and key clinical features.",
    "treatment": "1-2 sentences on common treatment approaches (medications, lifestyle, etc.).",
    "symptoms": ["list", "of", "3-5", "key", "symptoms"],
    "specialist": "The recommended specialist type (e.g., Pulmonologist, Cardiologist)"
}}

Be accurate and concise. Use plain language that a doctor would find useful.
"""
        try:
            client = self._get_client()
            response = await client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a medical reference assistant. Return only valid JSON without markdown formatting.",
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.3,
                max_tokens=600,
            )
            content = (response.choices[0].message.content or "").strip()
            try:
                return json.loads(content)
            except json.JSONDecodeError:
                json_match = re.search(
                    r"```(?:json)?\s*(\{.*?\})\s*```", content, re.DOTALL
                )
                if json_match:
                    return json.loads(json_match.group(1))
                json_match = re.search(r"(\{.*\})", content, re.DOTALL)
                if json_match:
                    return json.loads(json_match.group(1))
                raise
        except Exception as e:
            logger.error(f"LLM generation failed: {e}")
            raise


llm_client = LLMClient()
