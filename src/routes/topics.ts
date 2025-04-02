import express, { Request, Response } from 'express';

const router = express.Router();

// Define the topics array
const topics=[
  {
    name: "Introduction to Machine Learning",
    isPremium: false,
    subtopics: [
      {
        name: "Fundamentals of ML",
        info: "Basic concepts and real-world applications of Machine Learning",
        subSubtopics: [
          { name: "What is ML?", info: "Definition, history, and real-world applications" },
          { name: "Types of ML", info: "Supervised, Unsupervised, and Reinforcement Learning" },
          { name: "ML Workflow", info: "Data collection, preprocessing, model training, and evaluation" },
        ],
      },
      {
        name: "Mathematical Foundations",
        info: "Essential math concepts for understanding ML",
        subSubtopics: [
          { name: "Linear Algebra", info: "Vectors, matrices, and transformations" },
          { name: "Probability & Statistics", info: "Basic probability, distributions, and hypothesis testing" },
          { name: "Optimization", info: "Gradient Descent and Cost Functions" },
        ],
      },
    ],
  },
  {
    name: "Supervised Machine Learning",
    isPremium: false,
    subtopics: [
      {
        name: "Regression Models",
        info: "Predicting continuous values using ML algorithms",
        subSubtopics: [
          { name: "Linear Regression", info: "Simple and multiple linear regression" },
          { name: "Polynomial Regression", info: "Extending regression with polynomial features" },
          { name: "Regularization", info: "Ridge and Lasso regression for preventing overfitting" },
        ],
      },
      {
        name: "Classification Models",
        info: "Categorizing data using various ML techniques",
        subSubtopics: [
          { name: "Logistic Regression", info: "Binary classification using logistic function" },
          { name: "Decision Trees", info: "Tree-based models for decision-making" },
          { name: "Support Vector Machines", info: "Hyperplane-based classification" },
        ],
      },
      {
        name: "Neural Networks",
        info: "Deep learning techniques for supervised learning",
        subSubtopics: [
          { name: "Perceptron", info: "The fundamental unit of neural networks" },
          { name: "Backpropagation", info: "Training deep networks using gradient descent" },
          { name: "CNNs & RNNs", info: "Introduction to convolutional and recurrent networks" },
        ],
      },
    ],
  },
  {
    name: "Unsupervised Machine Learning",
    isPremium: true,
    subtopics: [
      {
        name: "Clustering Algorithms",
        info: "Grouping data without labeled outputs",
        subSubtopics: [
          { name: "K-Means Clustering", info: "Partitioning data into K clusters" },
          { name: "Hierarchical Clustering", info: "Building nested cluster structures" },
          { name: "DBSCAN", info: "Density-based clustering for complex shapes" },
        ],
      },
      {
        name: "Dimensionality Reduction",
        info: "Reducing the number of features in datasets",
        subSubtopics: [
          { name: "Principal Component Analysis (PCA)", info: "Transforming data into fewer dimensions" },
          { name: "t-SNE", info: "Visualizing high-dimensional data" },
          { name: "Autoencoders", info: "Using neural networks for feature extraction" },
        ],
      },
      {
        name: "Anomaly Detection",
        info: "Identifying outliers and unusual patterns in data",
        subSubtopics: [
          { name: "Isolation Forest", info: "Tree-based anomaly detection method" },
          { name: "One-Class SVM", info: "Detecting outliers with support vector machines" },
          { name: "Autoencoder-based Detection", info: "Using deep learning to detect anomalies" },
        ],
      },
    ],
  },
  {
    name: "JavaScript",
    isPremium: true,
    subtopics: [
      {
        name: "Fundamentals",
        info: "Core concepts of JavaScript programming language",
        subSubtopics: [
          { name: "Variables", info: "Learn about var, let, and const in JavaScript" },
          { name: "Data Types", info: "Understand primitive and reference types" },
          { name: "Functions", info: "Different ways to define and use functions" },
        ],
      },
      {
        name: "Advanced Concepts",
        info: "Deeper JavaScript knowledge for experienced developers",
        subSubtopics: [
          { name: "Closures", info: "Understanding lexical scope and closures" },
          { name: "Prototypes", info: "JavaScript's prototype-based inheritance" },
          { name: "Async/Await", info: "Modern asynchronous programming patterns" },
        ],
      },
    ],
  },
  {
    name: "React",
    isPremium: true,
    subtopics: [
      {
        name: "Components",
        info: "Building blocks of React applications",
        subSubtopics: [
          { name: "Functional Components", info: "Modern way to write React components" },
          { name: "Class Components", info: "Traditional component pattern in React" },
          { name: "Props & State", info: "Managing data flow in React applications" },
        ],
      },
      {
        name: "Hooks",
        info: "Functions that let you use React features in functional components",
        subSubtopics: [
          { name: "useState", info: "Managing local state in functional components" },
          { name: "useEffect", info: "Side effects in functional components" },
          { name: "useContext", info: "Consuming context in functional components" },
        ],
      },
    ],
  },
  {
    name: "Node.js",
    isPremium: true,
    subtopics: [
      {
        name: "Core Modules",
        info: "Built-in modules in Node.js",
        subSubtopics: [
          { name: "File System", info: "Working with files and directories" },
          { name: "HTTP", info: "Creating web servers and making HTTP requests" },
          { name: "Events", info: "Event-driven architecture in Node.js" },
        ],
      },
      {
        name: "Express",
        info: "Fast, unopinionated, minimalist web framework for Node.js",
        subSubtopics: [
          { name: "Routing", info: "Defining routes in Express applications" },
          { name: "Middleware", info: "Understanding Express middleware" },
          { name: "Error Handling", info: "Managing errors in Express applications" },
        ],
      },
    ],
  },
  {
    name: "Python",
    isPremium: true,
    subtopics: [
      {
        name: "Basics",
        info: "Fundamental concepts of Python programming",
        subSubtopics: [
          { name: "Syntax", info: "Basic syntax and structure of Python code" },
          { name: "Data Structures", info: "Lists, tuples, dictionaries, and sets" },
          { name: "Control Flow", info: "Conditionals and loops in Python" },
        ],
      },
      {
        name: "Advanced Python",
        info: "More complex Python concepts and techniques",
        subSubtopics: [
          { name: "Decorators", info: "Understanding and creating Python decorators" },
          { name: "Generators", info: "Working with Python generators and yield" },
          { name: "Context Managers", info: "Using with statements and creating context managers" },
        ],
      },
    ],
  },
  {
    name: "Machine Learning",
    isPremium: true,
    subtopics: [
      {
        name: "Supervised Learning",
        info: "Learning from labeled training data",
        subSubtopics: [
          { name: "Regression", info: "Predicting continuous values" },
          { name: "Classification", info: "Categorizing data into classes" },
          { name: "Evaluation Metrics", info: "Measuring model performance" },
        ],
      },
      {
        name: "Unsupervised Learning",
        info: "Finding patterns in unlabeled data",
        subSubtopics: [
          { name: "Clustering", info: "Grouping similar data points" },
          { name: "Dimensionality Reduction", info: "Reducing features while preserving information" },
          { name: "Anomaly Detection", info: "Identifying outliers in data" },
        ],
      },
    ],
  },
  {
    name: "Web Security",
    isPremium: true,
    subtopics: [
      {
        name: "Common Vulnerabilities",
        info: "Understanding and preventing security issues",
        subSubtopics: [
          { name: "XSS", info: "Cross-site scripting attacks and prevention" },
          { name: "CSRF", info: "Cross-site request forgery protection" },
          { name: "SQL Injection", info: "Preventing database injection attacks" },
        ],
      },
      {
        name: "Authentication",
        info: "Secure user authentication methods",
        subSubtopics: [
          { name: "JWT", info: "JSON Web Tokens for stateless authentication" },
          { name: "OAuth", info: "Open standard for access delegation" },
          { name: "2FA", info: "Two-factor authentication implementation" },
        ],
      },
    ],
  },
]

// Get all topics
router.get('/', async (req: Request, res: Response) => {
  try {
    res.json(topics);
  } catch (error) {
    console.error('Error fetching topics:', error);
    res.status(500).json({ error: 'Error fetching topics' });
  }
});

// Get single topic by name
router.get('/:name', async (req: Request, res: Response) => {
  try {
    const topic = topics.find(t => t.name.toLowerCase() === req.params.name.toLowerCase());
    
    if (!topic) {
      return res.status(404).json({ error: 'Topic not found' });
    }

    res.json(topic);
  } catch (error) {
    console.error('Error fetching topic:', error);
    res.status(500).json({ error: 'Error fetching topic' });
  }
});

export default router;