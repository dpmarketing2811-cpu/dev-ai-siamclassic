FROM node:20-alpine

WORKDIR /app

# Install dependencies required for parsing or crypto libraries
RUN apk add --no-cache openssl

COPY package*.json ./

RUN npm ci

COPY . .

# Generate Prisma Client (configured for PostgreSQL in Docker environment)
# In Docker, we dynamically replace SQLite provider with postgresql before generating
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/g' prisma/schema.prisma
RUN sed -i 's/generator_name = "prisma-client-js"/generator_name = "prisma-client-js"/g' prisma/schema.prisma
RUN npx prisma generate

# Build application
RUN npm run build

EXPOSE 3000

# Start server
CMD ["npm", "start"]
