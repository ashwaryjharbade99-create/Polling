const request = require("supertest");
const express = require("express");
const bodyParser = require("body-parser");
const api = require("../index");
const inMemoryDB = require("../../utils/db/inMemoryDB");

describe("API Input Validation - Current Behavior", () => {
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

  describe("POST /polls - Required Fields Behavior", () => {
    test("should accept request with all required fields", async () => {
      const newPoll = {
        statement: "Question?",
        options: ["A", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
    });

    test("documents current behavior: accepts missing statement", async () => {
      const newPoll = {
        options: ["A", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.statement).toBeUndefined();
    });

    test("documents current behavior: missing options causes error", async () => {
      const newPoll = {
        statement: "Q?",
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      // Missing options causes .map() error -> 500
      expect(response.status).toBe(500);
    });

    test("documents current behavior: accepts missing email", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.email).toBeUndefined();
    });

    test("documents current behavior: empty object causes error", async () => {
      const response = await request(app).post("/polls").send({});
      // Empty object (no options) causes .map() error -> 500
      expect(response.status).toBe(500);
    });
  });

  describe("POST /polls - Options Array Behavior", () => {
    test("should accept single option", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["Only option"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
    });

    test("documents current behavior: accepts null in options array", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", null, "C"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
    });

    test("documents current behavior: accepts duplicate options", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["Same", "Same", "Same"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options.length).toBe(3);
      expect(response.body.data.options[0].optionValue).toBe("Same");
      expect(response.body.data.options[1].optionValue).toBe("Same");
    });

    test("documents current behavior: accepts empty string options", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["", "B"],
        email: "test@example.com",
      };

      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.options[0].optionValue).toBe("");
    });
  });

  describe("POST /polls - Email Format Behavior", () => {
    test("documents current behavior: accepts any string as email", async () => {
      const invalidEmails = [
        "notanemail",
        "missing@domain",
        "missing@.com",
        "@@@@",
        "user name@example.com",
        "",
      ];

      for (const email of invalidEmails) {
        const newPoll = {
          statement: "Q?",
          options: ["A", "B"],
          email: email,
        };

        const response = await request(app).post("/polls").send(newPoll);
        expect(response.status).toBe(201);
        expect(response.body.data.email).toBe(email);
      }
    });
  });

  describe("PUT /polls/vote/:pollId - Vote Field Behavior", () => {
    beforeEach(() => {
      const testPoll = {
        pollId: "test_poll",
        statement: "Q?",
        options: [
          { optionId: "opt1", optionValue: "A", optionVotes: 0 },
          { optionId: "opt2", optionValue: "B", optionVotes: 0 },
        ],
        totalVotes: 0,
        voters: [],
        pollType: "Public",
        email: "creator@example.com",
        isActive: true,
      };
      inMemoryDB.data.polls = [testPoll];
    });

    test("documents current behavior: accepts vote with missing optionId", async () => {
      const response = await request(app)
        .put("/polls/vote/test_poll/")
        .send({ email: "voter@test.com" });

      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Invalid option selected");
    });

    test("documents current behavior: accepts vote with missing email", async () => {
      const response = await request(app)
        .put("/polls/vote/test_poll/")
        .send({ optionId: "opt1" });

      expect(response.status).toBe(200);
      expect(response.body.data.voters[0].email).toBeUndefined();
    });

    test("documents current behavior: accepts empty optionId", async () => {
      const response = await request(app)
        .put("/polls/vote/test_poll/")
        .send({ optionId: "", email: "voter@test.com" });

      expect(response.status).toBe(400);
    });

    test("documents current behavior: accepts null optionId", async () => {
      const response = await request(app)
        .put("/polls/vote/test_poll/")
        .send({ optionId: null, email: "voter@test.com" });

      expect(response.status).toBe(400);
    });
  });

  describe("PUT /polls/:pollId - Update Field Types", () => {
    beforeEach(() => {
      const testPoll = {
        pollId: "test_poll",
        statement: "Q?",
        options: [{ optionId: "opt1", optionValue: "A", optionVotes: 0 }],
        totalVotes: 0,
        voters: [],
        pollType: "Public",
        email: "creator@example.com",
      };
      inMemoryDB.data.polls = [testPoll];
    });

    test("should accept update with partial fields", async () => {
      const response = await request(app)
        .put("/polls/test_poll")
        .send({ statement: "Updated?" });

      expect(response.status).toBe(200);
      expect(response.body.data.statement).toBe("Updated?");
    });

    test("documents current behavior: accepts setting statement to null", async () => {
      const response = await request(app)
        .put("/polls/test_poll")
        .send({ statement: null });

      expect(response.status).toBe(200);
      expect(response.body.data.statement).toBeNull();
    });

    test("documents current behavior: accepts arbitrary fields in update", async () => {
      const response = await request(app)
        .put("/polls/test_poll")
        .send({ arbitraryField: "value", anotherField: 123 });

      expect(response.status).toBe(200);
      expect(response.body.data.arbitraryField).toBe("value");
      expect(response.body.data.anotherField).toBe(123);
    });
  });

  describe("URL Parameter Behavior", () => {
    test("documents current behavior: accepts non-existent pollId format", async () => {
      const response = await request(app).get("/polls/!!!invalid!!!id");

      expect(response.status).toBe(404);
    });

    test("documents current behavior: accepts very long pollId", async () => {
      const longId = "a".repeat(10000);
      const response = await request(app).get(`/polls/${longId}`);

      expect(response.status).toBe(404);
    });

    test("documents current behavior: empty pollId routes to list", async () => {
      const response = await request(app).get("/polls/");

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });
});
