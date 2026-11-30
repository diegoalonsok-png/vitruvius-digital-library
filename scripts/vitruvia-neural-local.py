"""Optional local Python/PyTorch server for the independent Vitruvia neural prototype.
Run from the repository: python -m pip install torch transformers; python scripts/vitruvia-neural-local.py
Open http://127.0.0.1:8765/vitruvia-neural.html. No paid APIs.
"""
import json
import threading
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
SYSTEM = ("Responde en el idioma de la pregunta, con claridad y precisión. "
          "Si es un nombre o término aislado, identifica y explica el tema. "
          "No inventes citas ni hechos. Reconoce lo que no sabes. No tienes acceso a Internet.")
ROOT = Path(__file__).resolve().parents[1]
lock = threading.Lock()
tokenizer = model = None

def answer(query):
    global tokenizer, model
    with lock:
        if model is None:
            tokenizer = AutoTokenizer.from_pretrained(MODEL)
            model = AutoModelForCausalLM.from_pretrained(MODEL, torch_dtype=torch.float32).eval()
        messages = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": query}]
        prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        inputs = tokenizer(prompt, return_tensors="pt")
        with torch.inference_mode():
            output = model.generate(**inputs, max_new_tokens=256, do_sample=False,
                                    repetition_penalty=1.08, pad_token_id=tokenizer.eos_token_id)
        return tokenizer.decode(output[0, inputs["input_ids"].shape[1]:], skip_special_tokens=True)

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, data, content_type="application/json; charset=utf-8"):
        body = json.dumps(data, ensure_ascii=False).encode() if isinstance(data, dict) else data
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] in ("/", "/vitruvia-neural.html"):
            self.reply(200, (ROOT / "vitruvia-neural.html").read_bytes(), "text/html; charset=utf-8")
        else:
            self.reply(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/api/vitruvia-neural":
            return self.reply(404, {"error": "Not found"})
        if self.headers.get("Origin") not in (None, "http://127.0.0.1:8765", "http://localhost:8765"):
            return self.reply(403, {"error": "Origin not permitted"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 12000:
                return self.reply(400, {"error": "Invalid request size"})
            query = json.loads(self.rfile.read(size)).get("query", "")
            if not isinstance(query, str) or not 0 < len(query.strip()) <= 2000:
                return self.reply(400, {"error": "Invalid query"})
            self.reply(200, {"answer": answer(query.strip())})
        except Exception as exc:
            self.reply(500, {"error": str(exc)})

if __name__ == "__main__":
    print("Vitruvia PyTorch: http://127.0.0.1:8765/vitruvia-neural.html")
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
