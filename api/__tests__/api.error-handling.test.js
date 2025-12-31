const request = require("supertest");
const express = require("express");
const bodyParser = require("body-parser");
const api = require("../index");
const inMemoryDB = require("../../utils/db/inMemoryDB");

describe("API Error Handling - Response Formats", () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(bodyParser.json());
    app.use(bodyParser.urlencoded({ extended: true }));
    api(app);
  });

  beforeEach(() => {
    inMemoryDB.data = { polls: [] };
  });

  describe("Error Response Format", () => {
    test("should return 404 error with correct structure", async () => {
      const response = await request(app).get("/polls/nonexistent");

      expect(response.status).toBe(404);
      expect(response.body.meta).toBeDefined();
      expect(response.body.meta.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });

    test("should return 400 error for invalid option", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;

      const response = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId: "nonexistent", email: "voter@test.com" });

      expect(response.status).toBe(400);
      expect(response.body.meta.status).toBe(400);
      expect(response.body.meta.message).toBe("Invalid option selected");
    });

    test("should return 403 error for unauthorized access", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      let pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ restrictedTo: ["validkey"] });

      const response = await request(app)
        .put(`/polls/vote/${updateRes.body.data.pollId}/`)
        .send({ optionId, email: "voter@test.com", key: "wrongkey" });

      expect(response.status).toBe(403);
      expect(response.body.meta.status).toBe(403);
      expect(response.body.meta.message).toBe(
        "You are not authorized to vote in this poll"
      );
    });
  });

  describe("Non-Existent Resource Handling", () => {
    test("should return 404 for GET non-existent poll", async () => {
      const response = await request(app).get("/polls/fake123");

      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });

    test("should return 404 for PUT update on non-existent poll", async () => {
      const response = await request(app)
        .put("/polls/fake123")
        .send({ statement: "Updated" });

      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });

    test("should return 404 for DELETE non-existent poll", async () => {
      const response = await request(app).delete("/polls/fake123");

      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });

    test("should return 404 for vote on non-existent poll", async () => {
      const response = await request(app)
        .put("/polls/vote/fake123/")
        .send({ optionId: "opt1", email: "voter@test.com" });

      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });
  });

  describe("Invalid Route Handling", () => {
    test("should return 400 for completely invalid route", async () => {
      const response = await request(app).get("/invalid/path");

      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Resource does not exist");
    });

    test("should return 400 for invalid POST route", async () => {
      const response = await request(app)
        .post("/invalid/endpoint")
        .send({ data: "test" });

      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Resource does not exist");
    });

    test("should return 400 for invalid DELETE route", async () => {
      const response = await request(app).delete("/invalid/endpoint");

      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Resource does not exist");
    });
  });

  describe("Vote Operation Error Cases", () => {
    test("should handle voting on option that doesn't exist", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;

      const response = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId: "nonexistent_option_id", email: "voter@test.com" });

      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Invalid option selected");
      const pollRes = await request(app).get(`/polls/${pollId}`);
      expect(pollRes.body.data.totalVotes).toBe(0);
    });

    test("documents current behavior: undefined optionId treated as invalid", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;

      const response = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ email: "voter@test.com" });

      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Invalid option selected");
    });
  });

  describe("Response Structure Consistency", () => {
    test("all success responses should have meta and data", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
      };

      const response = await request(app).post("/polls").send(newPoll);

      expect(response.body.meta).toBeDefined();
      expect(response.body.meta.status).toBeDefined();
      expect(response.body.meta.message).toBeDefined();
      expect(response.body.data).toBeDefined();
    });

    test("all error responses should have meta and message", async () => {
      const response = await request(app).get("/polls/nonexistent");

      expect(response.body.meta).toBeDefined();
      expect(response.body.meta.status).toBeDefined();
      expect(response.body.meta.message).toBeDefined();
    });

    test("health check response format", async () => {
      const response = await request(app).get("/");

      expect(response.status).toBe(200);
      expect(response.body.meta.status).toBe(200);
      expect(response.body.meta.message).toBe("Successfull");
      expect(response.body.data).toEqual([]);
    });
  });
});
