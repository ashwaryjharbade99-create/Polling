const db = {
  polls: [], // Array to store polls
};

const dbInit = () => {
  console.log("In-memory database initialized");
};

module.exports = { dbInit, db };
