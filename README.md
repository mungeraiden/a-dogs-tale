# A Dog's Tale

A Dog's Tale is a dog matching website that allows users to create accounts and dog profiles, discover other dogs, and connect through mutual likes. Users can browse profiles, filter by preferences, like or pass on dogs, and communicate with their matches through private conversations.

## Features

- **User Accounts:** Register, log in, and update account information.
- **Dog Profiles:** Create, view, edit, and delete dog profiles.
- **Activity Preferences:** Select activities such as playdates, walking, breeding, and dog sitting.
- **Browse Dogs:** Discover other available dog profiles.
- **Filtering:** Filter dog profiles by breed and activity preferences.
- **Dog Interactions:** Like or pass on other dog profiles.
- **Matching:** Automatically establish matches when two dogs like each other.
- **Messaging:** View conversations and send messages to matched users.
- **Persistent Storage:** Store user accounts, profiles, preferences, interactions, matches, and messages in MySQL.

## Built With

- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- MySQL
- JWT for authentication
- bcrypt for password hashing

## Project Structure

```text
a-dogs-tale/

├── css/
├── js/
├── index.html
├── browse.html
├── profile.html
├── matches.html
|── chat.html
|
├── server/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   └── server.js
|
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Running the Project

### 1. Clone the Repository

```bash
git clone https://github.com/mungeraiden/a-dogs-tale.git
cd a-dogs-tale
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up the Database

Create a MySQL database named `a_dogs_tale`.

Import the provided database SQL export to create the required tables and populate any included test data.

### 4. Configure Environment Variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure your MySQL connection details and JWT secret.

**Do not commit your `.env` file or share your database credentials.**

### 5. Start the Server

```bash
node server/server.js
```

### 6. Open the Application

Navigate to:

```text
http://localhost:3000/
```

## API Routes

### Authentication (`/api/auth`)

| Method | Endpoint    | Description          |
| ------ | ----------- | -------------------- |
| POST   | `/register` | Create an account    |
| POST   | `/login`    | Log in               |
| PUT    | `/account`  | Update account email |

### Dogs (`/api/dogs`)

| Method | Endpoint      | Description                           |
| ------ | ------------- | ------------------------------------- |
| GET    | `/`           | Browse and filter dog profiles        |
| POST   | `/`           | Create a dog profile                  |
| GET    | `/my-profile` | Retrieve the logged-in user's profile |
| PUT    | `/my-profile` | Update the user's dog profile         |
| DELETE | `/my-profile` | Delete the user's dog profile         |

### Interactions (`/api/interactions`)

| Method | Endpoint       | Description   |
| ------ | -------------- | ------------- |
| POST   | `/:dogId/like` | Like a dog    |
| POST   | `/:dogId/pass` | Pass on a dog |

### Matches and Messages (`/api/matches`)

| Method | Endpoint             | Description                    |
| ------ | -------------------- | ------------------------------ |
| GET    | `/`                  | Retrieve matches               |
| GET    | `/:matchId/messages` | Retrieve conversation messages |
| POST   | `/:matchId/messages` | Send a message                 |

## Database

The application uses MySQL to persist:

- User accounts
- Dog profiles
- Activity preferences
- Likes and passes
- Mutual matches
- Conversation messages

The database export provided with the project can be used to recreate the database structure and included test data.

## Notes

Authentication is handled using JSON Web Tokens (JWT), and passwords are securely hashed using bcrypt. Protected API routes require a valid authentication token.
