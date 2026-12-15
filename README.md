# CSE343 Lab 8 – Mini-Twitter REST API (Node.js + Express)

**Name:** Youssef Mohamed Elkady  **ID:** 2201500
**Course:** CSE343 Web Development – Ain Shams University, Faculty of Engineering

A Node.js backend built with **Express** that implements the mini-twitter REST API.
Data is stored in **JavaScript arrays and objects** (in memory), as the lab asks, so it resets every time the server restarts.

## Run it

```bash
npm install
npm start          # or: node server.js
```

Server: `http://localhost:3000`

## Project structure

```
CSE343-Lab8/
├── server.js       # Express app, storage arrays and all endpoints
├── package.json
└── README.md       # this file (API documentation)
```

---

# API Documentation

- **Base URL:** `http://localhost:3000`
- **Request/response format:** JSON (send `Content-Type: application/json` with a body)
- `express.json()` middleware parses the request body into `req.body`

## Endpoint summary

| # | Method | Path | Description |
|---|--------|------|-------------|
| 1 | GET | `/users` | List all users |
| 2 | GET | `/users/:id` | Get one user |
| 3 | POST | `/users` | Create a user |
| 4 | PUT | `/users/:id` | Update a user |
| 5 | DELETE | `/users/:id` | Delete a user (and their posts, comments, likes, follows) |
| 6 | GET | `/posts` | List all posts (filter with `?authorId=`) |
| 7 | GET | `/posts/:id` | Get one post |
| 8 | POST | `/posts` | Create a post |
| 9 | PUT | `/posts/:id` | Edit a post |
| 10 | DELETE | `/posts/:id` | Delete a post (and its comments) |
| 11 | POST | `/posts/:id/likes` | Like a post |
| 12 | DELETE | `/posts/:id/likes/:userId` | Unlike a post |
| 13 | GET | `/posts/:id/comments` | List comments on a post |
| 14 | POST | `/posts/:id/comments` | Add a comment to a post |
| 15 | DELETE | `/posts/:postId/comments/:commentId` | Delete a comment |
| 16 | POST | `/users/:id/follow` | User `:id` follows another user |
| 17 | DELETE | `/users/:id/follow/:followingId` | Unfollow |
| 18 | GET | `/users/:id/followers` | Users who follow `:id` |
| 19 | GET | `/users/:id/following` | Users that `:id` follows |
| 20 | GET | `/users/:id/feed` | Posts by followed users, newest first |

## Data models

```js
User    { id, username, name, createdAt }
Post    { id, authorId, title, content, likes: [userId, ...], createdAt }
Comment { id, postId, authorId, content, createdAt }
Follow  { followerId, followingId }
```

## Status codes

| Code | Meaning |
|------|---------|
| 200 OK | Request succeeded, data returned |
| 201 Created | Resource created |
| 204 No Content | Deleted successfully (empty body) |
| 400 Bad Request | Missing or invalid fields |
| 404 Not Found | User/post/comment/route does not exist |
| 409 Conflict | Duplicate (username taken, already liked, already following) |

Errors are returned as `{ "error": "message" }`.

---

## Users

### 1. GET `/users`
Returns all users.

**Response `200`**
```json
[
  { "id": 1, "username": "youssef", "name": "Youssef Elkady", "createdAt": "2026-12-09T14:08:23.033Z" }
]
```

### 2. GET `/users/:id`
**Response `200`** – the user object. **`404`** – `{ "error": "User not found" }`

### 3. POST `/users`
**Body**
```json
{ "username": "youssef", "name": "Youssef Elkady" }
```
| Field | Type | Required |
|-------|------|----------|
| username | string | yes (unique) |
| name | string | yes |

**Response `201`** – the created user.
**`400`** – missing field. **`409`** – `{ "error": "username already taken" }`

### 4. PUT `/users/:id`
**Body** (any of)
```json
{ "username": "omar_h", "name": "Omar H. Mahmoud" }
```
**Response `200`** – the updated user. **`404`** – user not found.

### 5. DELETE `/users/:id`
Deletes the user plus their posts, comments, likes and follow relations.
**Response `204`** (no body). **`404`** – user not found.

---

## Posts

### 6. GET `/posts`
Optional query: `?authorId=2` returns only that user's posts.

**Response `200`**
```json
[
  { "id": 2, "authorId": 2, "title": "Node.js", "content": "The event loop is awesome", "likes": [], "createdAt": "..." }
]
```

### 7. GET `/posts/:id`
**Response `200`** – the post. **`404`** – `{ "error": "Post not found" }`

### 8. POST `/posts`
**Body**
```json
{ "authorId": 1, "title": "Hello", "content": "My first post on mini-twitter!" }
```
| Field | Type | Required |
|-------|------|----------|
| authorId | number | yes (must be an existing user) |
| title | string | yes |
| content | string | yes |

**Response `201`**
```json
{ "id": 1, "authorId": 1, "title": "Hello", "content": "My first post on mini-twitter!", "likes": [], "createdAt": "..." }
```
**`400`** – missing field. **`404`** – author not found.

### 9. PUT `/posts/:id`
**Body** (any of)
```json
{ "title": "Hello", "content": "My first post on mini-twitter! (edited)" }
```
**Response `200`** – the updated post. **`404`** – post not found.

### 10. DELETE `/posts/:id`
Deletes the post and its comments. **Response `204`**. **`404`** – post not found.

---

## Likes

### 11. POST `/posts/:id/likes`
**Body**
```json
{ "userId": 2 }
```
**Response `201`**
```json
{ "postId": 1, "likes": 1 }
```
**`404`** – post or user not found. **`409`** – `{ "error": "User already liked this post" }`

### 12. DELETE `/posts/:id/likes/:userId`
**Response `204`**. **`404`** – post or like not found.

---

## Comments

### 13. GET `/posts/:id/comments`
**Response `200`**
```json
[
  { "id": 1, "postId": 1, "authorId": 2, "content": "Welcome!", "createdAt": "..." }
]
```

### 14. POST `/posts/:id/comments`
**Body**
```json
{ "authorId": 2, "content": "Welcome!" }
```
**Response `201`** – the created comment.
**`400`** – missing field. **`404`** – post or author not found.

### 15. DELETE `/posts/:postId/comments/:commentId`
**Response `204`**. **`404`** – `{ "error": "Comment not found" }`

---

## Follows & Feed

### 16. POST `/users/:id/follow`
User `:id` follows `followingId`.

**Body**
```json
{ "followingId": 2 }
```
**Response `201`**
```json
{ "followerId": 1, "followingId": 2 }
```
**`400`** – following yourself. **`404`** – user not found. **`409`** – already following.

### 17. DELETE `/users/:id/follow/:followingId`
**Response `204`**. **`404`** – follow relation not found.

### 18. GET `/users/:id/followers`
**Response `200`** – array of user objects who follow `:id`.

### 19. GET `/users/:id/following`
**Response `200`** – array of user objects that `:id` follows.

### 20. GET `/users/:id/feed`
**Response `200`** – posts written by the users that `:id` follows, newest first.

---

## Example with `fetch()` (front end)

```js
const res = await fetch("http://localhost:3000/posts", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ authorId: 1, title: "Hello", content: "My first post!" }),
});
const post = await res.json();
```

## Example with curl

```bash
curl -X POST http://localhost:3000/users -H "Content-Type: application/json" \
     -d '{"username":"youssef","name":"Youssef Elkady"}'

curl http://localhost:3000/users/1/feed
```

## Screenshots

Testing screenshots (server logs and every endpoint called with curl) are in the [`screenshots/`](screenshots) folder.
