# Use a Node.js 18 base image
FROM node:22

# Set the working directory
WORKDIR /usr/src/app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the backend code
COPY . .

# DB_HOST and JWT_SECRET are read from Docker secrets (/run/secrets/*) or env vars
# Expose the port the app runs on
EXPOSE 5000

# Command to run the app
CMD ["npm", "start"]
