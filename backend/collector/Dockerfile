# syntax=docker/dockerfile:1.7

FROM python:3.12-slim-bookworm

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

COPY requirements.txt ./requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt \
    && playwright install --with-deps chromium

COPY app ./app

RUN adduser --system --uid 10001 appuser \
    && chown -R appuser:root /app \
    && chown -R appuser:root /ms-playwright

USER appuser

CMD ["python", "-m", "app.collector"]
