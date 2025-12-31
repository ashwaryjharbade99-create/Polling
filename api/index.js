const resuables = require("../utils/resuables/index");
const { apiResponse, httpConstants } = resuables;
const dbWrapper = require("../utils/db/dbWrapper");
const { nanoid } = require("nanoid");

const api = (server) => {
  server.get("/", (req, res) => {
    const code = httpConstants.success;
    res.status(code).json(apiResponse(code, "Successfull"));
  });

  server.put("/polls/vote/:pollId/", async (req, res) => {
    const code = httpConstants.success;
    const poll = await dbWrapper.find("polls", { pollId: req.params.pollId });
    if (!poll) {
      const code = httpConstants.not_found;
      return res.status(code).json(apiResponse(code, "Poll not found"));
    }
    console.log("Poll Retrieved:", req.body); 
    const { optionId, email, key } = req.body || {};
    if (poll.pollType === "Private") {
      if (poll.restrictedTo.length > 0 && !poll.restrictedTo.includes(key)) {
        const code = httpConstants.forbidden;
        return res.status(code).json(apiResponse(code, "You are not authorized to vote in this poll"));
      }
    }
    // Voting Logic
    const option = poll.options.find((opt) => opt.optionId === optionId);
    if (!option) {
      const code = httpConstants.bad_request;
      return res.status(code).json(apiResponse(code, "Invalid option selected"));
    }
    option.optionVotes += 1;
    poll.totalVotes += 1;
    poll.voters.push({ voterId: nanoid(), optionValue: option.optionValue, email, ipAddress: req.ip });
    const updatedPoll = await dbWrapper.update("polls", { pollId: req.params.pollId }, poll);
    res.status(code).json(apiResponse(code, "Successfull", updatedPoll));
  });

  // Create a new poll
  server.post("/polls", async (req, res) => {
    const { statement, options, pollType, email } = req.body;
    const poll = {
      pollId: nanoid(),
      statement,
      refImage: null,
      options: options.map((opt) => ({ optionId: nanoid(), optionValue: opt, optionVotes: 0 })),
      totalVotes: 0,
      pollType: pollType || "Private",
      voters: [],
      restrictedTo: [],
      email,
      pollTitle: "ABCD",
      isActive: true, 
      isAnonymous: false,
      isMultipleVotesAllowed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await dbWrapper.save("polls", poll);
    const code = httpConstants.created;
    res.status(code).json(apiResponse(code, "Poll created successfully", poll));
  });

  // Get all polls
  server.get("/polls", async (req, res) => {
    const polls = await dbWrapper.findAll("polls");
    const code = httpConstants.success;
    res.status(code).json(apiResponse(code, "Polls retrieved successfully", polls));
  });

  // Get a specific poll
  server.get("/polls/:pollId", async (req, res) => {
    const poll = await dbWrapper.find("polls", { pollId: req.params.pollId });
    if (!poll) {
      const code = httpConstants.not_found;
      return res.status(code).json(apiResponse(code, "Poll not found"));
    }
    const code = httpConstants.success;
    res.status(code).json(apiResponse(code, "Poll retrieved successfully", poll));
  });

  // Update a poll
  server.put("/polls/:pollId", async (req, res) => {
    const updatedPoll = await dbWrapper.update("polls", { pollId: req.params.pollId }, req.body);
    if (!updatedPoll) {
      const code = httpConstants.not_found;
      return res.status(code).json(apiResponse(code, "Poll not found"));
    }
    const code = httpConstants.success;
    res.status(code).json(apiResponse(code, "Poll updated successfully", updatedPoll));
  });

  // Delete a poll
  server.delete("/polls/:pollId", async (req, res) => {
    const deleted = await dbWrapper.remove("polls", { pollId: req.params.pollId });
    if (!deleted) {
      const code = httpConstants.not_found;
      return res.status(code).json(apiResponse(code, "Poll not found"));
    }
    const code = httpConstants.success;
    res.status(code).json(apiResponse(code, "Poll deleted successfully"));
  });

  // Default route
  server.all("*", (req, res) => {
    const code = httpConstants.bad_request;
    res.status(code).json(apiResponse(code, "Resource does not exist"));
  });
};

module.exports = api;
