const request = require("supertest");
const express = require("express");
const bodyParser = require("body-parser");
const api = require("../index");
const inMemoryDB = require("../../utils/db/inMemoryDB");

describe("API Edge Cases - Boundary Conditions", () => {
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

  describe("Edge Case: Very Long Strings", () => {
    test("should accept statement with 1000 characters", async () => {
      const longStatement = "A".repeat(1000);
      const newPoll = {
        statement: longStatement,
        options: ["Yes", "No"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.statement.length).toBe(1000);
      expect(response.body.data.statement).toBe(longStatement);
    });

    test("should accept option values with 500 characters", async () => {
      const longOption = "B".repeat(500);
      const newPoll = {
        statement: "Test",
        options: [longOption, "Short"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options[0].optionValue.length).toBe(500);
    });

    test("should accept email with maximum valid length", async () => {
      const longEmail = "a".repeat(50) + "@example.com";
      const newPoll = {
        statement: "Test",
        options: ["A", "B"],
        email: longEmail,
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.email).toBe(longEmail);
    });
  });

  describe("Edge Case: Many Options", () => {
    test("should accept 100 options in a single poll", async () => {
      const manyOptions = Array.from(
        { length: 100 },
        (_, i) => `Option ${i + 1}`
      );
      const newPoll = {
        statement: "Which option?",
        options: manyOptions,
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options.length).toBe(100);
    });

    test("should find correct option when poll has 50 options", async () => {
      const manyOptions = Array.from({ length: 50 }, (_, i) => `Opt${i}`);
      const newPoll = {
        statement: "Test",
        options: manyOptions,
        email: "test@example.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const targetOptionId = createRes.body.data.options[25].optionId;

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId: targetOptionId, email: "voter@test.com" });

      expect(voteRes.status).toBe(200);
      expect(voteRes.body.data.options[25].optionVotes).toBe(1);
    });
  });

  describe("Edge Case: Special Characters", () => {
    test("should handle statement with unicode characters", async () => {
      const unicodeStatement = "What is your favorite? 你好 🌟 Ñoño";
      const newPoll = {
        statement: unicodeStatement,
        options: ["Yes", "No"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.statement).toBe(unicodeStatement);
    });

    test("should handle option values with special chars", async () => {
      const newPoll = {
        statement: "Test",
        options: ["Option!@#$%", "Normal Option"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options[0].optionValue).toBe("Option!@#$%");
    });

    test("should handle emails with + addressing", async () => {
      const plusEmail = "user+tag@example.com";
      const newPoll = {
        statement: "Test",
        options: ["A", "B"],
        email: plusEmail,
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.email).toBe(plusEmail);
    });
  });

  describe("Edge Case: Whitespace Handling", () => {
    test("should accept statement with leading/trailing whitespace", async () => {
      const newPoll = {
        statement: "   Question with spaces   ",
        options: ["Yes", "No"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.statement).toBe("   Question with spaces   ");
    });

    test("should accept option with internal whitespace", async () => {
      const newPoll = {
        statement: "Test",
        options: ["   Option with spaces   ", "Normal"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options[0].optionValue).toBe(
        "   Option with spaces   "
      );
    });

    test("should handle options that are only whitespace", async () => {
      const newPoll = {
        statement: "Test",
        options: ["   ", "Normal"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options[0].optionValue).toBe("   ");
    });
  });

  describe("Edge Case: Minimum Values", () => {
    test("should accept poll with exactly 2 options (minimum)", async () => {
      const newPoll = {
        statement: "A",
        options: ["X", "Y"],
        email: "a@b.c",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options.length).toBe(2);
    });

    test("should accept 1 character statement", async () => {
      const newPoll = {
        statement: "Q",
        options: ["A", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.statement).toBe("Q");
    });

    test("should accept single character option", async () => {
      const newPoll = {
        statement: "Q",
        options: ["A", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options[0].optionValue).toBe("A");
    });
  });

  describe("Edge Case: Zero and Large Vote Counts", () => {
    test("should handle poll with zero votes initially", async () => {
      const newPoll = {
        statement: "Test",
        options: ["A", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.body.data.totalVotes).toBe(0);
      expect(response.body.data.options[0].optionVotes).toBe(0);
      expect(response.body.data.options[1].optionVotes).toBe(0);
    });

    test("should maintain correct vote counts after 100 votes", async () => {
      const newPoll = {
        statement: "Test",
        options: ["A", "B"],
        email: "test@example.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      for (let i = 0; i < 100; i++) {
        await request(app)
          .put(`/polls/vote/${pollId}/`)
          .send({ optionId, email: `voter${i}@test.com` });
      }

      const getRes = await request(app).get(`/polls/${pollId}`);
      expect(getRes.body.data.totalVotes).toBe(100);
      expect(getRes.body.data.options[0].optionVotes).toBe(100);
    });
  });

  describe("Edge Case: Timestamp Formats", () => {
    test("should have valid ISO 8601 createdAt timestamp", async () => {
      const newPoll = {
        statement: "Test",
        options: ["A", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      const createdAt = response.body.data.createdAt;

      expect(new Date(createdAt).toISOString()).toBe(createdAt);
    });

    test("createdAt and updatedAt should be equal for new poll", async () => {
      const newPoll = {
        statement: "Test",
        options: ["A", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.body.data.createdAt).toBe(response.body.data.updatedAt);
    });
  });
});
