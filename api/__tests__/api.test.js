const request = require("supertest");
const express = require("express");
const bodyParser = require("body-parser");
const api = require("../index");
const inMemoryDB = require("../../utils/db/inMemoryDB");
const { nanoid } = require("nanoid");

describe("API Endpoints - Polling Application", () => {
  let app;

  beforeAll(() => {
    // Create a fresh Express app for testing
    app = express();
    app.use(bodyParser.json());
    app.use(bodyParser.urlencoded({ extended: true }));
    
    // Register API routes
    api(app);
  });

  beforeEach(() => {
    // Reset database before each test
    inMemoryDB.data = { polls: [] };

    // Create test polls
    const poll1 = {
      pollId: "poll_1",
      statement: "What is your favorite programming language?",
      refImage: null,
      options: [
        { optionId: "opt_1", optionValue: "JavaScript", optionVotes: 10 },
        { optionId: "opt_2", optionValue: "Python", optionVotes: 15 },
      ],
      totalVotes: 25,
      pollType: "Public",
      pollKey: "1234",
      voters: [],
      restrictedTo: [],
      email: "test@example.com",
      pollTitle: "Programming Language Poll",
      isActive: true,
      isAnonymous: false,
      isMultipleVotesAllowed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const poll2 = {
      pollId: "poll_2",
      statement: "Private poll with restrictions",
      refImage: null,
      options: [
        { optionId: "opt_3", optionValue: "Option 1", optionVotes: 0 },
        { optionId: "opt_4", optionValue: "Option 2", optionVotes: 0 },
      ],
      totalVotes: 0,
      pollType: "Private",
      pollKey: "secure_key",
      voters: [],
      restrictedTo: ["admin_key"],
      email: "admin@example.com",
      pollTitle: "Private Poll",
      isActive: true,
      isAnonymous: true,
      isMultipleVotesAllowed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    inMemoryDB.data.polls = [poll1, poll2];
  });

  describe("GET /", () => {
    test("should return success status 200", async () => {
      const response = await request(app).get("/");
      expect(response.status).toBe(200);
      expect(response.body.meta.message).toBe("Successfull");
    });
  });

  describe("GET /polls", () => {
    test("should retrieve all polls with status 200", async () => {
      const response = await request(app).get("/polls");
      expect(response.status).toBe(200);
      expect(response.body.meta.message).toBe("Polls retrieved successfully");
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(2);
    });

    test("should return empty array when no polls exist", async () => {
      inMemoryDB.data.polls = [];
      const response = await request(app).get("/polls");
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
    });
  });

  describe("GET /polls/:pollId", () => {
    test("should retrieve a specific poll by ID with status 200", async () => {
      const response = await request(app).get("/polls/poll_1");
      expect(response.status).toBe(200);
      expect(response.body.meta.message).toBe("Poll retrieved successfully");
      expect(response.body.data.pollId).toBe("poll_1");
      expect(response.body.data.statement).toBe("What is your favorite programming language?");
    });

    test("should return 404 for non-existent poll", async () => {
      const response = await request(app).get("/polls/non_existent_poll");
      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });
  });

  describe("POST /polls", () => {
    test("should create a new poll with status 201", async () => {
      const newPoll = {
        statement: "Do you like Node.js?",
        options: ["Yes", "No", "Maybe"],
        pollType: "Public",
        email: "user@example.com",
      };
      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.meta.message).toBe("Poll created successfully");
      expect(response.body.data.statement).toBe("Do you like Node.js?");
      expect(response.body.data.options.length).toBe(3);
      expect(response.body.data.totalVotes).toBe(0);
      expect(response.body.data.pollType).toBe("Public");
      expect(response.body.data.email).toBe("user@example.com");
    });

    test("should set pollType to Private by default", async () => {
      const newPoll = {
        statement: "Test poll",
        options: ["A", "B"],
        email: "test@example.com",
      };
      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.pollType).toBe("Private");
    });

    test("should initialize voters and restrictedTo as empty arrays", async () => {
      const newPoll = {
        statement: "Test poll",
        options: ["A", "B"],
        email: "test@example.com",
      };
      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      expect(response.body.data.voters).toEqual([]);
      expect(response.body.data.restrictedTo).toEqual([]);
    });

    test("should include all required poll properties", async () => {
      const newPoll = {
        statement: "Test poll",
        options: ["A", "B"],
        email: "test@example.com",
      };
      const response = await request(app).post("/polls").send(newPoll);
      expect(response.status).toBe(201);
      const poll = response.body.data;
      expect(poll.pollId).toBeDefined();
      expect(poll.statement).toBeDefined();
      expect(poll.refImage).toBe(null);
      expect(poll.options).toBeDefined();
      expect(poll.totalVotes).toBe(0);
      expect(poll.pollType).toBeDefined();
      expect(poll.voters).toBeDefined();
      expect(poll.isActive).toBe(true);
      expect(poll.isAnonymous).toBe(false);
      expect(poll.isMultipleVotesAllowed).toBe(false);
      expect(poll.createdAt).toBeDefined();
      expect(poll.updatedAt).toBeDefined();
    });
  });

  describe("PUT /polls/:pollId", () => {
    test("should update a poll with status 200", async () => {
      const updates = { statement: "Updated statement" };
      const response = await request(app).put("/polls/poll_1").send(updates);
      expect(response.status).toBe(200);
      expect(response.body.meta.message).toBe("Poll updated successfully");
      expect(response.body.data.statement).toBe("Updated statement");
      expect(response.body.data.pollId).toBe("poll_1");
    });

    test("should return 404 when updating non-existent poll", async () => {
      const updates = { statement: "Updated" };
      const response = await request(app).put("/polls/non_existent").send(updates);
      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });

    test("should preserve other poll properties when updating", async () => {
      const updates = { statement: "New statement" };
      const response = await request(app).put("/polls/poll_1").send(updates);
      expect(response.status).toBe(200);
      expect(response.body.data.email).toBe("test@example.com");
      expect(response.body.data.totalVotes).toBe(25);
    });
  });

  describe("DELETE /polls/:pollId", () => {
    test("should delete a poll with status 200", async () => {
      const response = await request(app).delete("/polls/poll_1");
      expect(response.status).toBe(200);
      expect(response.body.meta.message).toBe("Poll deleted successfully");

      // Verify poll was deleted
      const getResponse = await request(app).get("/polls/poll_1");
      expect(getResponse.status).toBe(404);
    });

    test("should return 404 when deleting non-existent poll", async () => {
      const response = await request(app).delete("/polls/non_existent");
      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });
  });

  describe("PUT /polls/vote/:pollId/", () => {
    test("should handle voting successfully with status 200", async () => {
      const voteData = { optionId: "opt_1", email: "voter@example.com" };
      const response = await request(app).put("/polls/vote/poll_1/").send(voteData);
      expect(response.status).toBe(200);
      expect(response.body.meta.message).toBe("Successfull");
      expect(response.body.data.totalVotes).toBe(26);
      expect(response.body.data.voters.length).toBe(1);
      expect(response.body.data.voters[0].email).toBe("voter@example.com");
    });

    test("should increment option votes correctly", async () => {
      const voteData = { optionId: "opt_1", email: "voter@example.com" };
      const response = await request(app).put("/polls/vote/poll_1/").send(voteData);
      expect(response.status).toBe(200);
      const votedOption = response.body.data.options.find((opt) => opt.optionId === "opt_1");
      expect(votedOption.optionVotes).toBe(11);
    });

    test("should return 404 when voting on non-existent poll", async () => {
      const voteData = { optionId: "opt_1", email: "voter@example.com" };
      const response = await request(app).put("/polls/vote/non_existent/").send(voteData);
      expect(response.status).toBe(404);
      expect(response.body.meta.message).toBe("Poll not found");
    });

    test("should return 400 for invalid option", async () => {
      const voteData = { optionId: "invalid_option", email: "voter@example.com" };
      const response = await request(app).put("/polls/vote/poll_1/").send(voteData);
      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Invalid option selected");
    });

    test("should return 403 when voting on private poll without valid key", async () => {
      const voteData = { optionId: "opt_3", email: "voter@example.com", key: "invalid_key" };
      const response = await request(app).put("/polls/vote/poll_2/").send(voteData);
      expect(response.status).toBe(403);
      expect(response.body.meta.message).toBe("You are not authorized to vote in this poll");
    });

    test("should allow voting on private poll with valid key", async () => {
      const voteData = { optionId: "opt_3", email: "voter@example.com", key: "admin_key" };
      const response = await request(app).put("/polls/vote/poll_2/").send(voteData);
      expect(response.status).toBe(200);
      expect(response.body.data.totalVotes).toBe(1);
    });

    test("should record voter information correctly", async () => {
      const voteData = { optionId: "opt_1", email: "voter@example.com" };
      const response = await request(app).put("/polls/vote/poll_1/").send(voteData);
      expect(response.status).toBe(200);
      const voter = response.body.data.voters[0];
      expect(voter.email).toBe("voter@example.com");
      expect(voter.voterId).toBeDefined();
      expect(voter.optionValue).toBe("JavaScript");
    });
  });

  describe("Invalid Routes", () => {
    test("should return 400 for non-existent route", async () => {
      const response = await request(app).get("/invalid/route");
      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Resource does not exist");
    });

    test("should return 400 for POST on non-existent route", async () => {
      const response = await request(app).post("/invalid/endpoint").send({});
      expect(response.status).toBe(400);
      expect(response.body.meta.message).toBe("Resource does not exist");
    });
  });
});