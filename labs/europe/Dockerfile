FROM python:3.13-slim AS verify
WORKDIR /course
COPY lab.py serve.py ./
RUN python -B lab.py --reference

FROM python:3.13-slim
WORKDIR /course
COPY --from=verify /course/*.py ./
USER 10001:10001
EXPOSE 8080
CMD ["python","-B","serve.py"]
