from sentence_transformers import SentenceTransformer
import sys, json, numpy as np

model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

def get_embedding(text):
    return model.encode(text).tolist()

def cosine_sim(a, b):
    a, b = np.array(a), np.array(b)
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))

if __name__ == "__main__":
    data = json.loads(sys.stdin.read())
    query = data.get("query")
    dataset = data.get("dataset", [])

    if not dataset or not query:
        print(json.dumps({"best_match": None, "best_score": 0}))
        sys.exit(0)

    query_emb = get_embedding(query)
    best_match, best_score = None, -1

    for item in dataset:
        if "question" in item:
            item_emb = get_embedding(item["question"])
            score = cosine_sim(query_emb, item_emb)
            if score > best_score:
                best_score, best_match = score, item

    result = {
        "best_match": best_match,
        "best_score": best_score
    }
    print(json.dumps(result))
