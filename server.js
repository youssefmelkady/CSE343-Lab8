const express = require("express");
const app = express();
app.use(express.json());

// arrays to store the data
const users = [];
const posts = [];
const comments = [];
const follows = [];

let nextUserId = 1;
let nextPostId = 1;
let nextCommentId = 1;

// find by id
const findUser = (id) => users.find((u) => u.id === Number(id));
const findPost = (id) => posts.find((p) => p.id === Number(id));

// users
// get all users
app.get("/users", (req, res) => {
  res.json(users);
});

// get user by id
app.get("/users/:id", (req, res) => {
  const user = findUser(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

// add new user
app.post("/users", (req, res) => {
  const { username, name } = req.body;
  if (!username || !name) {
    return res.status(400).json({ error: "username and name are required" });
  }
  if (users.some((u) => u.username === username)) {
    return res.status(409).json({ error: "username already taken" });
  }
  const user = { id: nextUserId++, username, name, createdAt: new Date().toISOString() };
  console.log(`Adding this new user ${JSON.stringify(user)}`);
  users.push(user);
  res.status(201).json(user);
});

// edit user
app.put("/users/:id", (req, res) => {
  const user = findUser(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  if (req.body.username !== undefined) user.username = req.body.username;
  if (req.body.name !== undefined) user.name = req.body.name;
  res.json(user);
});

// delete user
app.delete("/users/:id", (req, res) => {
  const index = users.findIndex((u) => u.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "User not found" });
  const id = users[index].id;
  users.splice(index, 1);

  // also delete his posts, comments, likes and follows
  for (let i = posts.length - 1; i >= 0; i--) {
    if (posts[i].authorId === id) posts.splice(i, 1);
    else posts[i].likes = posts[i].likes.filter((uid) => uid !== id);
  }
  for (let i = comments.length - 1; i >= 0; i--) {
    if (comments[i].authorId === id || !findPost(comments[i].postId)) comments.splice(i, 1);
  }
  for (let i = follows.length - 1; i >= 0; i--) {
    if (follows[i].followerId === id || follows[i].followingId === id) follows.splice(i, 1);
  }
  res.status(204).end();
});

// posts
// get all posts (or posts of one author)
app.get("/posts", (req, res) => {
  let result = posts;
  if (req.query.authorId) {
    result = posts.filter((p) => p.authorId === Number(req.query.authorId));
  }
  res.json(result);
});

// get post by id
app.get("/posts/:id", (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  res.json(post);
});

// add new post
app.post("/posts", (req, res) => {
  const { authorId, title, content } = req.body;
  if (!authorId || !title || !content) {
    return res.status(400).json({ error: "authorId, title and content are required" });
  }
  if (!findUser(authorId)) return res.status(404).json({ error: "Author not found" });

  const post = {
    id: nextPostId++,
    authorId: Number(authorId),
    title,
    content,
    likes: [],
    createdAt: new Date().toISOString(),
  };
  console.log(`Adding this new post ${JSON.stringify(post)}`);
  posts.push(post);
  console.log(`Posts: ${JSON.stringify(posts)}`);
  res.status(201).json(post);
});

// edit post
app.put("/posts/:id", (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  if (req.body.title !== undefined) post.title = req.body.title;
  if (req.body.content !== undefined) post.content = req.body.content;
  res.json(post);
});

// delete post and its comments
app.delete("/posts/:id", (req, res) => {
  const index = posts.findIndex((p) => p.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "Post not found" });
  const id = posts[index].id;
  posts.splice(index, 1);
  for (let i = comments.length - 1; i >= 0; i--) {
    if (comments[i].postId === id) comments.splice(i, 1);
  }
  res.status(204).end();
});

// likes
// like post
app.post("/posts/:id/likes", (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  const userId = Number(req.body.userId);
  if (!findUser(userId)) return res.status(404).json({ error: "User not found" });
  if (post.likes.includes(userId)) {
    return res.status(409).json({ error: "User already liked this post" });
  }
  post.likes.push(userId);
  res.status(201).json({ postId: post.id, likes: post.likes.length });
});

// unlike post
app.delete("/posts/:id/likes/:userId", (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  const userId = Number(req.params.userId);
  if (!post.likes.includes(userId)) {
    return res.status(404).json({ error: "Like not found" });
  }
  post.likes = post.likes.filter((uid) => uid !== userId);
  res.status(204).end();
});

// comments
// get comments of a post
app.get("/posts/:id/comments", (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  res.json(comments.filter((c) => c.postId === post.id));
});

// add comment
app.post("/posts/:id/comments", (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  const { authorId, content } = req.body;
  if (!authorId || !content) {
    return res.status(400).json({ error: "authorId and content are required" });
  }
  if (!findUser(authorId)) return res.status(404).json({ error: "Author not found" });

  const comment = {
    id: nextCommentId++,
    postId: post.id,
    authorId: Number(authorId),
    content,
    createdAt: new Date().toISOString(),
  };
  comments.push(comment);
  res.status(201).json(comment);
});

// delete comment
app.delete("/posts/:postId/comments/:commentId", (req, res) => {
  const index = comments.findIndex(
    (c) => c.id === Number(req.params.commentId) && c.postId === Number(req.params.postId)
  );
  if (index === -1) return res.status(404).json({ error: "Comment not found" });
  comments.splice(index, 1);
  res.status(204).end();
});

// follows
// follow user
app.post("/users/:id/follow", (req, res) => {
  const follower = findUser(req.params.id);
  const following = findUser(req.body.followingId);
  if (!follower || !following) return res.status(404).json({ error: "User not found" });
  if (follower.id === following.id) {
    return res.status(400).json({ error: "A user cannot follow themselves" });
  }
  if (follows.some((f) => f.followerId === follower.id && f.followingId === following.id)) {
    return res.status(409).json({ error: "Already following" });
  }
  const follow = { followerId: follower.id, followingId: following.id };
  follows.push(follow);
  res.status(201).json(follow);
});

// unfollow user
app.delete("/users/:id/follow/:followingId", (req, res) => {
  const index = follows.findIndex(
    (f) => f.followerId === Number(req.params.id) && f.followingId === Number(req.params.followingId)
  );
  if (index === -1) return res.status(404).json({ error: "Follow relation not found" });
  follows.splice(index, 1);
  res.status(204).end();
});

// get followers
app.get("/users/:id/followers", (req, res) => {
  const user = findUser(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  const result = follows.filter((f) => f.followingId === user.id).map((f) => findUser(f.followerId));
  res.json(result);
});

// get following
app.get("/users/:id/following", (req, res) => {
  const user = findUser(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  const result = follows.filter((f) => f.followerId === user.id).map((f) => findUser(f.followingId));
  res.json(result);
});

// feed: posts of people he follows, newest first
app.get("/users/:id/feed", (req, res) => {
  const user = findUser(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  const followingIds = follows.filter((f) => f.followerId === user.id).map((f) => f.followingId);
  const feed = posts.filter((p) => followingIds.includes(p.authorId)).slice().reverse();
  res.json(feed);
});

// any other route
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
