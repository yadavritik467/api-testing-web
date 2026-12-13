FROM node:20

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npx prisma generate --schema prisma/schema

EXPOSE 4500

CMD ["sh", "-c", "npx prisma generate --schema prisma/schema && npx prisma db push --schema prisma/schema && npx prisma db seed && exec ./node_modules/.bin/nodemon --legacy-watch --watch src --ext ts,json --signal SIGTERM --exec \"./node_modules/.bin/tsx src/index.ts\""]
