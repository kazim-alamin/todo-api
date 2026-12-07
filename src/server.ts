import express from "express";

const app = express();

const PORT = 5000;

app.use(express.json());

app.get("/", (req, res) => {
  //   console.log(req.query);

  res.json({ message: "Success" });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
