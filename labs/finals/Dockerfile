FROM python:3.12-slim
COPY quote.py /srv/quote.py
USER 65532:65532
ENTRYPOINT ["python", "-IB", "/srv/quote.py", "--pod"]
