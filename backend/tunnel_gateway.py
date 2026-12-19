import os
from contextlib import asynccontextmanager
from secrets import compare_digest

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Request, Response

load_dotenv()
gateway_key = os.environ["XARIDSCAN_GATEWAY_KEY"]
if len(gateway_key) < 32:
    raise RuntimeError("XARIDSCAN_GATEWAY_KEY must be at least 32 characters")


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient(base_url="http://127.0.0.1:8000", timeout=75) as client:
        app.state.client = client
        yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.api_route("/api/{path:path}", methods=["GET", "POST", "HEAD"])
async def relay(path: str, request: Request):
    if not compare_digest(request.headers.get("x-xaridscan-gateway-key", "").encode(), gateway_key.encode()):
        return Response(status_code=403)

    headers = {name: request.headers[name] for name in ("authorization", "content-type") if name in request.headers}
    try:
        upstream = await request.app.state.client.request(
            request.method,
            f"/api/{path}",
            params=request.query_params.multi_items(),
            headers=headers,
            content=await request.body() if request.method == "POST" else None,
        )
    except httpx.RequestError:
        return Response(status_code=502)

    response_headers = {name: upstream.headers[name] for name in ("content-type", "www-authenticate") if name in upstream.headers}
    status_code = upstream.status_code
    if 300 <= status_code < 400:
        return Response(status_code=502)
    return Response(upstream.content, status_code=status_code, headers={**response_headers, "cache-control": "private, no-store"})
