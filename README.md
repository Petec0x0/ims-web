# ims-web

An Inventory Management System for tracking inventory, sales and stock across one or more stores. Built with the MERN stack (MongoDB, Express, React, Node.js).

## Organizations, departments and users

- **Organization**: created by the person who signs up ("Create an organization"). That person is the **owner** and an **admin**.
- **Departments**: each store or branch. Each department has its own **stock (products)**, **sales** and **staff**. Brands, categories, suppliers and customers are shared by the whole organization.
- **Admins** see every department. They switch between departments, or "All departments", with the selector in the top bar. They manage departments (**Administration → Departments**), users and their access (**Users & access**), and the receipt details (**Settings**).
- **Staff** belong to one department. They only see the features the admin ticked for them, for example a cashier with only *Point of sale*. The server enforces this as well, not just the menu.

| Feature key | What it unlocks |
|---|---|
| `overview` | Dashboard statistics |
| `pos` | Point of sale and printing receipts |
| `sales` | Sales history |
| `inventory` | Add, edit and delete products and stock |
| `customers`, `suppliers`, `brands`, `categories` | Managing those lists |

Data from before departments existed is moved into a **"Main Store"** department automatically the first time the new version starts. Nothing is deleted.

---

## For store owners (no developer tools needed)

The portable bundle is a folder like this:

```
IMS/
  Start IMS.cmd        <- double-click this
  launcher.js
  node/                portable Node.js (node.exe)
  mongodb/bin/         portable MongoDB (mongod.exe)
  server/              the program, with the built app in server/client/build
  db_data/             your data (created automatically). Back this folder up!
```

1. Double-click **Start IMS.cmd** (or `startIMS.exe`). There is no separate setup step: the first start creates the database folder and a unique security key.
2. Your browser opens at `http://localhost:5000`. On the first run, click **Create an organization**.
3. Other computers or tablets **on the same network** open the "On the network" address printed in the window, for example `http://192.168.1.20:5000`. If they can't connect, allow Node.js through Windows Firewall when Windows asks.
4. Keep the window open while you work. **Close the window to stop IMS.** The database shuts down cleanly. You don't need to restart the computer.

To back up, stop IMS and copy the `db_data` and `server/uploads` folders.

### Building the bundle (developer)

```
cd client && npm ci && npm run build
rm -rf ../server/client && mkdir -p ../server/client && mv build ../server/client/build
cd ../server && npm ci --omit=dev
```

Then copy `node/` (portable Node.js 20 or 22 LTS) and `mongodb/` (portable MongoDB server zip) next to `launcher.js`. You can delete the `*.pdb` debug files in `mongodb/bin` to save about 1 GB.

---

## For developers

### Prerequisites

- Node.js 18+ (20 or 22 LTS recommended)
- MongoDB 6+ (or Docker)

### Local development

```
cd server && npm install
cd ../client && npm install
```

`server/.env` is optional. Without it, the server uses `mongodb://127.0.0.1:27017/ims` and writes a random `JWT_SECRET` to `server/.env` on its first start.

```
DB_HOST=mongodb://localhost:27017/ims
JWT_SECRET=a_long_random_string
# PORT=5000
# SESSION_HOURS=12
# COOKIE_SECURE=true   # only when served over HTTPS
```

Run `npm run dev` in `server/` (API with nodemon plus the React dev server). Open http://localhost:3000.

### Docker

```
mkdir -p secrets
echo "mongodb://mongo:27017/ims" > secrets/db_host.txt
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))" > secrets/jwt_secret.txt
docker compose up --build
```

Open http://localhost:5000. Data and uploaded images are kept in Docker volumes. MongoDB is not published outside the Docker network.
