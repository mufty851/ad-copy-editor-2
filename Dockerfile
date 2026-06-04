FROM node:18-slim

WORKDIR /app

# Install build dependencies (needed for native modules like better-sqlite3)
RUN apt-get update && apt-get install -y python3 make g++ && apt-get clean

# Install root dependencies
COPY package*.json ./
RUN npm install

# Install client dependencies
COPY client/package*.json ./client/
RUN cd client && npm install

# Copy the rest of the application
COPY . .

# Build the React frontend (creates client/dist/)
RUN cd client && npm run build

# Expose only the backend port (server now serves the built frontend too)
EXPOSE 3001

# Start only the server (which serves both API and static frontend)
CMD ["npm", "run", "server"]
