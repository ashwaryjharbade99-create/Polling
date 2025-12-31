const request = require("supertest");
const express = require("express");
const bodyParser = require("body-parser");
const api = require("../index");
const inMemoryDB = require("../../utils/db/inMemoryDB");

describe("API Authorization - Access Control", () => {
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

  describe("Public Poll Voting", () => {
    test("should allow voting on public poll without key", async () => {
      const newPoll = {
        statement: "Public Q?",
        options: ["A", "B"],
        pollType: "Public",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com" });

      expect(voteRes.status).toBe(200);
      expect(voteRes.body.data.totalVotes).toBe(1);
    });

    test("should allow voting on public poll with key present", async () => {
      const newPoll = {
        statement: "Public Q?",
        options: ["A", "B"],
        pollType: "Public",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com", key: "anykey" });

      expect(voteRes.status).toBe(200);
      expect(voteRes.body.data.totalVotes).toBe(1);
    });
  });

  describe("Private Poll Voting - No Restrictions", () => {
    test("should allow voting on private poll with empty restrictedTo", async () => {
      const newPoll = {
        statement: "Private Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      expect(createRes.body.data.restrictedTo).toEqual([]);

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com" });

      expect(voteRes.status).toBe(200);
    });

    test("should allow voting on private poll without key if restrictedTo is empty", async () => {
      const newPoll = {
        statement: "Private Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com" });

      expect(voteRes.status).toBe(200);
    });
  });

  describe("Private Poll Voting - With Restrictions", () => {
    test("should allow voting with valid key", async () => {
      const newPoll = {
        statement: "Private Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      let pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ restrictedTo: ["secret123"] });

      pollId = updateRes.body.data.pollId;

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com", key: "secret123" });

      expect(voteRes.status).toBe(200);
    });

    test("should reject voting with invalid key", async () => {
      const newPoll = {
        statement: "Private Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      let pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ restrictedTo: ["secret123"] });

      const voteRes = await request(app)
        .put(`/polls/vote/${updateRes.body.data.pollId}/`)
        .send({ optionId, email: "voter@test.com", key: "wrongkey" });

      expect(voteRes.status).toBe(403);
      expect(voteRes.body.meta.message).toBe(
        "You are not authorized to vote in this poll"
      );
    });

    test("should reject voting without key when key is required", async () => {
      const newPoll = {
        statement: "Private Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      let pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ restrictedTo: ["secret123"] });

      const voteRes = await request(app)
        .put(`/polls/vote/${updateRes.body.data.pollId}/`)
        .send({ optionId, email: "voter@test.com" });

      expect(voteRes.status).toBe(403);
    });

    test("should allow voting with one of multiple valid keys", async () => {
      const newPoll = {
        statement: "Private Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      let pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ restrictedTo: ["key1", "key2", "key3"] });

      const voteRes = await request(app)
        .put(`/polls/vote/${updateRes.body.data.pollId}/`)
        .send({ optionId, email: "voter@test.com", key: "key2" });

      expect(voteRes.status).toBe(200);
    });
  });

  describe("Key Authorization Edge Cases", () => {
    test("documents current behavior: treats null key as missing key", async () => {
      const newPoll = {
        statement: "Private Q?",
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

      const voteRes = await request(app)
        .put(`/polls/vote/${updateRes.body.data.pollId}/`)
        .send({ optionId, email: "voter@test.com", key: null });

      expect(voteRes.status).toBe(403);
    });

    test("documents current behavior: empty string key matches empty string restriction", async () => {
      const newPoll = {
        statement: "Private Q?",
        options: ["A", "B"],
        pollType: "Private",
        email: "creator@test.com",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      let pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ restrictedTo: [""] });

      const voteRes = await request(app)
        .put(`/polls/vote/${updateRes.body.data.pollId}/`)
        .send({ optionId, email: "voter@test.com", key: "" });

      expect(voteRes.status).toBe(200);
    });
  });
});
