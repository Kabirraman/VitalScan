_cache: dict[str, tuple[int, object]] = {}


def get_or_build(report_id: str, text: str, chat_agent):
    key_len = len(text)
    cached = _cache.get(report_id)
    if cached and cached[0] == key_len:
        return cached[1]
    store = chat_agent.build_vector_store(text)
    _cache[report_id] = (key_len, store)
    return store
