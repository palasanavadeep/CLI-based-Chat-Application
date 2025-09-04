# CLI Chat Application

A simple command-line interface (CLI) based chat application built using Node.js. This application allows users to send messages, create groups, and manage conversations directly from the terminal.

## Features
- Send messages to private or group conversations.
- Create and manage group chats.
- Check user online status.
- Join or leave group conversations.

## Prerequisites
- [Node.js](https://nodejs.org/) installed on your system.
- Basic knowledge of terminal/command-line usage.

## Installation
1. Clone the repository:
    ```bash
    git clone https://github.com/your-repo/cli-chat-app.git
    cd cli-chat-app
    ```

2. Install dependencies:
    ```bash
    npm install
    ```

## Usage
1. Start the application:
    ```bash
    node app.js
    ```

2. Use the following commands to interact with the application:

    | Command                                   | Description                                      |
    |-------------------------------------------|--------------------------------------------------|
    | `msg <conversationId> <message>`          | Send a message to a conversation (group/private).|
    | `create-group <groupName> <memberIds>`    | Create a group conversation.                    |
    | `create-chat <userId>`                    | Start a private conversation with a user.       |
    | `join <groupId>`                          | Join a group conversation.                      |
    | `leave <groupId>`                         | Leave a group conversation.                     |
    | `check <userId>`                          | Check if a user is online.                      |
    | `exit`                                    | Exit the application.                           |

## Example
- Send a message to a group:
  ```bash
  msg 12345 "Hello, everyone!"
  ```

- Create a new group:
  ```bash
  create-group "Study Group" 101,102,103
  ```

- Check if a user is online:
  ```bash
  check 101
  ```

## License
This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Contributing
Feel free to submit issues or pull requests to improve the application.

Happy chatting!