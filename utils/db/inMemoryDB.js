class InMemoryDB {
  constructor() {
    this.data = {};
  }

  create(collection, item) {
    if (!this.data[collection]) {
      this.data[collection] = [];
    }
    this.data[collection].push(item);
    return item;
  }

  find(collection, query) {
    if (!this.data[collection]) return [];
    return this.data[collection].filter((item) => {
      return Object.keys(query).every((key) => item[key] === query[key]);
    });
  }

  findOne(collection, query) {
    if (!this.data[collection]) return null;
    return this.data[collection].find((item) => {
      return Object.keys(query).every((key) => item[key] === query[key]);
    });
  }

  update(collection, query, updates) {
    if (!this.data[collection]) return null;
    const item = this.data[collection].find((item) => {
      return Object.keys(query).every((key) => item[key] === query[key]);
    });
    if (item) {
      Object.assign(item, updates);
    }
    return item;
  }

  delete(collection, query) {
    if (!this.data[collection]) return false;
    const initialLength = this.data[collection].length;
    this.data[collection] = this.data[collection].filter((item) => {
      return !Object.keys(query).every((key) => item[key] === query[key]);
    });
    return this.data[collection].length < initialLength;
  }
}

const inMemoryDB = new InMemoryDB();

// Example usage for Polling
inMemoryDB.create("polls", {
  pollId: "poll_1",
  statement: "What is your favorite programming language?",
  refImage: null,
  options: [
    { 
      optionId: "opt1",
      optionValue: "JavaScript",
      optionVotes: 10
    },
    { 
      optionId: "opt2",
      optionValue: "Python",
      optionVotes: 15
    },
    { 
      optionId: "opt3",
      optionValue: "Java",
      optionVotes: 5
    },
  ],
  voters: [
    {
      voterId: "user1",
      optionValue: "JavaScript",
      email: "user1@example.com",
      ipAddress: "1000:2000:3000:4000",
      timestamp: "2024-01-01T10:00:00Z"
    },
  ],
  restrictedTo: [],
  totalVotes: 30,
  pollType: "Public",
  pollTitle: "abcd",
  email: "user1@example.com",
  isActive: true,
  isAnonymous: false,
  isMultipleVotesAllowed: false,
  createdAt: "2024-01-01T09:00:00Z",
  updatedAt: "2024-01-01T11:00:00Z"
});

module.exports = inMemoryDB;