FROM node:20-alpine

# sharp deps
RUN apk add --no-cache vips vips-dev build-base python3 make g++

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev
COPY . .

ENV PORT=8080
EXPOSE 8080
CMD ["npm","start"]