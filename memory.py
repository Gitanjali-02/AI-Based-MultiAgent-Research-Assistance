import numpy as np
import faiss
from sentence_transformers import SentenceTransformer

embed_model = SentenceTransformer("all-MiniLM-L6-v2")


class Memory:
    def __init__(self):
        self.docs = []
        self.index = None

    def add(self, texts):
        chunks = [
            text[i:i + 500]
            for text in texts
            if text and text.strip()
            for i in range(0, len(text), 500)
        ]

        if not chunks:
            return

        # सगळे chunks एकदम encode केल्याने वेळ वाचतो
        vectors = embed_model.encode(chunks, normalize_embeddings=True)
        vectors = np.asarray(vectors, dtype="float32")

        if self.index is None:
            self.index = faiss.IndexFlatIP(vectors.shape[1])

        self.index.add(vectors)
        self.docs.extend(chunks)

    def search(self, q, k=5):
        if self.index is None:
            return []

        vector = embed_model.encode([q], normalize_embeddings=True)
        vector = np.asarray(vector, dtype="float32")

        # docs पेक्षा जास्त results मागू नका
        _, ids = self.index.search(vector, min(k, len(self.docs)))

        return [self.docs[i] for i in ids[0] if i >= 0]