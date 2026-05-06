# Socket Chat

A warm, minimal realtime chat app built with Express and Socket.IO.

## Features

- Live messaging with typing indicators
- Username join flow with presence updates
- Online user list
- Message history (in-memory, last 100)
- Mobile-friendly layout

## Getting Started

```bash
npm install
npm run dev
```

Then open http://localhost:9000 in two browser windows to chat.

## Scripts

- `npm start` - Run the production server
- `npm run dev` - Run with hot reload
- `npm run lint` - Lint the codebase
- `npm run format` - Format with Prettier

## Project Structure

```
public/
  app.js
  styles.css
  index.html
index.js
```

## Screenshots

Add screenshots in a `docs/` folder and update this section with image links.

## Notes

Message history resets on server restart. If you want persistence, plug in a database (SQLite/Postgres).
