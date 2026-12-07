FROM node:24-alpine AS build

WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build -w @ltwnc/shared
RUN npm run build -w @ltwnc/api

FROM node:24-alpine AS runtime

ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/apps/api ./apps/api
COPY --from=build /app/packages ./packages

EXPOSE 4000
CMD ["npm", "run", "start", "-w", "@ltwnc/api"]
