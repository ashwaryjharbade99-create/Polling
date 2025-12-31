const request = require("supertest");
const express = require("express");
const bodyParser = require("body-parser");
const api = require("../index");
const inMemoryDB = require("../../utils/db/inMemoryDB");

describe("API Data Integrity - State Consistency", () => {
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

  describe("Vote Recording Accuracy", () => {
    test("should increment option votes by exactly 1 per vote", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const vote1 = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter1@test.com" });

      expect(vote1.body.data.options[0].optionVotes).toBe(1);
      expect(vote1.body.data.totalVotes).toBe(1);

      const vote2 = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter2@test.com" });

      expect(vote2.body.data.options[0].optionVotes).toBe(2);
      expect(vote2.body.data.totalVotes).toBe(2);

      const optionId2 = vote2.body.data.options[1].optionId;
      const vote3 = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId: optionId2, email: "voter3@test.com" });

      expect(vote3.body.data.options[0].optionVotes).toBe(2);
      expect(vote3.body.data.options[1].optionVotes).toBe(1);
      expect(vote3.body.data.totalVotes).toBe(3);
    });

    test("should maintain consistency between totalVotes and sum of option votes", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B", "C"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;

      for (let i = 0; i < 3; i++) {
        for (let j = 0; j <= i; j++) {
          const pollRes = await request(app).get(`/polls/${pollId}`);
          const optionId = pollRes.body.data.options[i].optionId;

          await request(app)
            .put(`/polls/vote/${pollId}/`)
            .send({ optionId, email: `voter${i}_${j}@test.com` });
        }
      }

      const finalRes = await request(app).get(`/polls/${pollId}`);
      const poll = finalRes.body.data;
      const sumOfVotes = poll.options.reduce(
        (sum, opt) => sum + opt.optionVotes,
        0
      );

      expect(poll.totalVotes).toBe(sumOfVotes);
    });

    test("should record voter information for each vote", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com" });

      const voter = voteRes.body.data.voters[0];
      expect(voter.voterId).toBeDefined();
      expect(voter.email).toBe("voter@test.com");
      expect(voter.optionValue).toBe("A");
      expect(voter.ipAddress).toBeDefined();
    });

    test("should accumulate voters list without losing previous voters", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      for (let i = 1; i <= 3; i++) {
        await request(app)
          .put(`/polls/vote/${pollId}/`)
          .send({ optionId, email: `voter${i}@test.com` });
      }

      const finalRes = await request(app).get(`/polls/${pollId}`);
      const voters = finalRes.body.data.voters;

      expect(voters.length).toBe(3);
      expect(voters.map((v) => v.email)).toEqual([
        "voter1@test.com",
        "voter2@test.com",
        "voter3@test.com",
      ]);
    });
  });

  describe("Poll Metadata Consistency", () => {
    test("should maintain all required fields after updates", async () => {
      const newPoll = {
        statement: "Original?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const originalPoll = createRes.body.data;

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ statement: "Updated?" });

      const updatedPoll = updateRes.body.data;

      expect(updatedPoll.pollId).toBe(originalPoll.pollId);
      expect(updatedPoll.createdAt).toBe(originalPoll.createdAt);
      expect(updatedPoll.options.length).toBe(originalPoll.options.length);
      expect(updatedPoll.totalVotes).toBe(originalPoll.totalVotes);
    });

    test("should preserve option IDs across votes", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const originalOptionIds = createRes.body.data.options.map(
        (o) => o.optionId
      );

      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({
          optionId: originalOptionIds[0],
          email: "voter@test.com",
        });

      const newOptionIds = voteRes.body.data.options.map((o) => o.optionId);

      expect(newOptionIds).toEqual(originalOptionIds);
    });

    test("should preserve all option values and vote counts after update", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B", "C"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;

      const originalOptions = [...createRes.body.data.options];

      const updateRes = await request(app)
        .put(`/polls/${pollId}`)
        .send({ statement: "Different?" });

      const updatedOptions = updateRes.body.data.options;

      expect(updatedOptions.length).toBe(originalOptions.length);
      updatedOptions.forEach((opt, i) => {
        expect(opt.optionId).toBe(originalOptions[i].optionId);
        expect(opt.optionValue).toBe(originalOptions[i].optionValue);
        expect(opt.optionVotes).toBe(originalOptions[i].optionVotes);
      });
    });
  });

  describe("Voter Uniqueness Behavior", () => {
    test("documents current behavior: allows same voter to vote multiple times", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com" });

      const secondVote = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter@test.com" });

      expect(secondVote.status).toBe(200);
      expect(secondVote.body.data.voters.length).toBe(2);
      expect(secondVote.body.data.voters[0].email).toBe("voter@test.com");
      expect(secondVote.body.data.voters[1].email).toBe("voter@test.com");
    });

    test("documents current behavior: allows same IP to vote multiple times", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["A", "B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const optionId = createRes.body.data.options[0].optionId;

      await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter1@test.com" });

      const secondVote = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId, email: "voter2@test.com" });

      const voters = secondVote.body.data.voters;
      expect(voters[0].ipAddress).toBe(voters[1].ipAddress);
    });
  });

  describe("Options Array Integrity", () => {
    test("should not modify option array when poll is retrieved", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["Option A", "Option B"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;
      const originalOptions = JSON.stringify(createRes.body.data.options);

      const res1 = await request(app).get(`/polls/${pollId}`);
      const res2 = await request(app).get(`/polls/${pollId}`);

      expect(JSON.stringify(res1.body.data.options)).toBe(originalOptions);
      expect(JSON.stringify(res2.body.data.options)).toBe(originalOptions);
    });

    test("should maintain option order after votes", async () => {
      const newPoll = {
        statement: "Q?",
        options: ["First", "Second", "Third", "Fourth"],
        email: "creator@test.com",
        pollType: "Public",
      };

      const createRes = await request(app).post("/polls").send(newPoll);
      const pollId = createRes.body.data.pollId;

      const lastOptionId = createRes.body.data.options[3].optionId;
      const voteRes = await request(app)
        .put(`/polls/vote/${pollId}/`)
        .send({ optionId: lastOptionId, email: "voter@test.com" });

      const options = voteRes.body.data.options;
      expect(options[0].optionValue).toBe("First");
      expect(options[1].optionValue).toBe("Second");
      expect(options[2].optionValue).toBe("Third");
      expect(options[3].optionValue).toBe("Fourth");
      expect(options[3].optionVotes).toBe(1);
    });
  });
});
