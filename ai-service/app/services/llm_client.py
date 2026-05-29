import requests
import json
import re
import time

MAX_RETRIES = 3

# Provider configs: (base_url, models, auth_header_format)
PROVIDERS = {
    "groq": {
        "url": "https://api.groq.com/openai/v1/chat/completions",
        "models": ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
        "format": "openai",
    },
    "cerebras": {
        "url": "https://api.cerebras.ai/v1/chat/completions",
        "models": ["llama-3.3-70b", "llama-3.1-8b"],
        "format": "openai",
    },
    "openrouter": {
        "url": "https://openrouter.ai/api/v1/chat/completions",
        "models": ["meta-llama/llama-3.3-70b-instruct:free", "mistralai/mistral-7b-instruct:free"],
        "format": "openai",
    },
    "openai": {
        "url": "https://api.openai.com/v1/chat/completions",
        "models": ["gpt-4o-mini", "gpt-4o"],
        "format": "openai",
    },
    "mistral": {
        "url": "https://api.mistral.ai/v1/chat/completions",
        "models": ["mistral-small-latest", "mistral-large-latest"],
        "format": "openai",
    },
    "gemini": {
        "url": "https://generativelanguage.googleapis.com/v1beta/models",
        "models": ["gemini-2.0-flash", "gemini-2.0-flash-lite"],
        "format": "gemini",
    },
    "anthropic": {
        "url": "https://api.anthropic.com/v1/messages",
        "models": ["claude-sonnet-4-20250514", "claude-haiku-4-20250414"],
        "format": "anthropic",
    },
    "cohere": {
        "url": "https://api.cohere.com/v2/chat",
        "models": ["command-r-plus", "command-r"],
        "format": "cohere",
    },
}

# Auto mode: try these free providers in order
AUTO_PROVIDERS = ["groq", "cerebras", "openrouter", "gemini"]


def query_llm(prompt: str, system: str = "", api_key: str = None, provider: str = "groq") -> str:
    """Route to the correct provider with auto-retry."""
    if not api_key:
        raise RuntimeError("No API key provided. Add your API key in Settings.")

    config = PROVIDERS.get(provider)
    if not config:
        raise RuntimeError(f"Unknown provider: {provider}")

    fmt = config["format"]
    if fmt == "openai":
        return _query_openai_format(prompt, system, api_key, config)
    elif fmt == "gemini":
        return _query_gemini(prompt, system, api_key, config)
    elif fmt == "anthropic":
        return _query_anthropic(prompt, system, api_key, config)
    elif fmt == "cohere":
        return _query_cohere(prompt, system, api_key, config)
    else:
        raise RuntimeError(f"Unsupported format: {fmt}")


def _query_openai_format(prompt: str, system: str, api_key: str, config: dict) -> str:
    """Works for: Groq, Cerebras, OpenRouter, OpenAI, Mistral."""
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    last_error = None
    for attempt in range(MAX_RETRIES):
        for model in config["models"]:
            try:
                resp = requests.post(
                    config["url"],
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "messages": messages,
                        "temperature": 0.7,
                        "max_tokens": 4096,
                    },
                    timeout=90,
                )

                if resp.status_code == 200:
                    data = resp.json()
                    try:
                        return data["choices"][0]["message"]["content"]
                    except (KeyError, IndexError, TypeError):
                        last_error = f"Unexpected response from {model}: {str(data)[:200]}"
                        continue

                if resp.status_code == 429:
                    match = re.search(r"retry.* ([\d.]+)s", resp.text, re.IGNORECASE)
                    wait = min(float(match.group(1)) if match else 15, 60)
                    last_error = f"Rate limited on {model}. Waiting {wait:.0f}s (attempt {attempt+1}/{MAX_RETRIES})"
                    print(f"[LLM] {last_error}")
                    time.sleep(wait)
                    break

                if resp.status_code in (401, 403):
                    raise RuntimeError(f"Invalid API key for this provider. Check your key in Settings.")

                last_error = f"API error {resp.status_code}: {resp.text[:200]}"

            except RuntimeError:
                raise
            except requests.exceptions.Timeout:
                last_error = f"Request to {model} timed out."
                continue
            except Exception as e:
                last_error = str(e)
                continue
        else:
            break

    raise RuntimeError(last_error or "All models failed after retries.")


def _query_gemini(prompt: str, system: str, api_key: str, config: dict) -> str:
    full_prompt = f"{system}\n\n{prompt}" if system else prompt
    payload = {
        "contents": [{"parts": [{"text": full_prompt}]}],
        "generationConfig": {"temperature": 0.7, "maxOutputTokens": 4096},
    }

    last_error = None
    for attempt in range(MAX_RETRIES):
        for model in config["models"]:
            try:
                resp = requests.post(
                    f"{config['url']}/{model}:generateContent?key={api_key}",
                    json=payload, timeout=90,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    try:
                        return data["candidates"][0]["content"]["parts"][0]["text"]
                    except (KeyError, IndexError, TypeError):
                        last_error = f"Unexpected Gemini response: {str(data)[:200]}"
                        continue
                if resp.status_code == 429:
                    match = re.search(r"retry in ([\d.]+)s", resp.text)
                    wait = min(float(match.group(1)) if match else 15, 60)
                    last_error = f"Gemini rate limited. Waiting {wait:.0f}s (attempt {attempt+1}/{MAX_RETRIES})"
                    print(f"[LLM] {last_error}")
                    time.sleep(wait)
                    break
                if resp.status_code in (400, 401, 403):
                    raise RuntimeError("Invalid Gemini API key.")
                last_error = f"Gemini error {resp.status_code}"
            except RuntimeError:
                raise
            except Exception as e:
                last_error = str(e)
                continue
        else:
            break

    raise RuntimeError(last_error or "Gemini failed after retries.")


def _query_anthropic(prompt: str, system: str, api_key: str, config: dict) -> str:
    """Anthropic Claude API."""
    last_error = None
    for model in config["models"]:
        try:
            body = {
                "model": model,
                "max_tokens": 4096,
                "messages": [{"role": "user", "content": prompt}],
            }
            if system:
                body["system"] = system

            resp = requests.post(
                config["url"],
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "Content-Type": "application/json",
                },
                json=body, timeout=90,
            )

            if resp.status_code == 200:
                data = resp.json()
                return data["content"][0]["text"]
            if resp.status_code in (401, 403):
                raise RuntimeError("Invalid Anthropic API key.")
            if resp.status_code == 429:
                last_error = "Anthropic rate limited. Wait and retry."
                time.sleep(15)
                continue
            last_error = f"Anthropic error {resp.status_code}: {resp.text[:200]}"
        except RuntimeError:
            raise
        except Exception as e:
            last_error = str(e)
            continue

    raise RuntimeError(last_error or "Anthropic failed.")


def _query_cohere(prompt: str, system: str, api_key: str, config: dict) -> str:
    """Cohere API."""
    last_error = None
    for model in config["models"]:
        try:
            messages = []
            if system:
                messages.append({"role": "system", "content": system})
            messages.append({"role": "user", "content": prompt})

            resp = requests.post(
                config["url"],
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={"model": model, "messages": messages},
                timeout=90,
            )

            if resp.status_code == 200:
                data = resp.json()
                return data["message"]["content"][0]["text"]
            if resp.status_code in (401, 403):
                raise RuntimeError("Invalid Cohere API key.")
            if resp.status_code == 429:
                last_error = "Cohere rate limited. Wait and retry."
                time.sleep(15)
                continue
            last_error = f"Cohere error {resp.status_code}: {resp.text[:200]}"
        except RuntimeError:
            raise
        except Exception as e:
            last_error = str(e)
            continue

    raise RuntimeError(last_error or "Cohere failed.")


def query_llm_json(prompt: str, system: str = "", api_key: str = None, provider: str = "groq") -> dict:
    """Query LLM and parse response as JSON."""
    raw = query_llm(prompt, system, api_key, provider)

    try:
        if "```json" in raw:
            raw = raw.split("```json")[1].split("```")[0]
        elif "```" in raw:
            raw = raw.split("```")[1].split("```")[0]
        return json.loads(raw.strip())
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}") + 1
        if start >= 0 and end > start:
            return json.loads(raw[start:end])
        return {"raw_response": raw}
