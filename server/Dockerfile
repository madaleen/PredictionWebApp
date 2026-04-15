FROM oven/bun:1.3.9

WORKDIR /app

COPY package.json bun.lock* bunfig.toml* tsconfig.json ./
RUN bun install --frozen-lockfile

COPY . .

RUN chmod +x /app/docker-entrypoint.sh


ENV NODE_ENV=development
ENV HOST=0.0.0.0
ENV PORT=4000

EXPOSE 4000

CMD ["bash", "/app/docker-entrypoint.sh"]
