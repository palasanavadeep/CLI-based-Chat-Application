import io from "socket.io-client";
import readline from "readline";
const socket = io("http://localhost:8080");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const help = () => {
  console.log("\nCommands for app");
  console.log("msg <conversationId> <message>          => Send message to conversation (group or private)");
  console.log("create-group <groupName> <memberIds>    => Create a group conversation");
  console.log("create-chat <userId>                    => Start private conversation with user");
  console.log("join <groupId>                          => Join a group");
  console.log("leave <groupId>                         => Leave a group");
  console.log("check <userId>                          => Check if a user is online");
  console.log("exit                                    => Exit the application\n");
};

let userName = "";
rl.question("Enter your username: ", (input) => {
  userName = input.trim();
  socket.emit("register", userName);
  console.log(`User ${userName} connected to server successfully`);
  help();
  rl.prompt();
});

rl.on("line", (input) => {
  const [cmd, ...rest] = input.trim().split(" ");

  if (cmd === "msg") {
    const conversationId = rest[0];
    const message = rest.slice(1).join(" ");
    socket.emit("send-message", {
      conversationId,
      message,
    });
  } else if (cmd === "create-group") {
    const groupName = rest[0];
    const memberIds = rest.slice(1);
    socket.emit("create-conversation", {
      name: groupName,
      members: memberIds,
      isGroup: true,
    });
  } else if (cmd === "create-chat") {
    const userId = rest[0];
    socket.emit("create-conversation", {
      members: [userId],
      isGroup: false,
    });
  } else if (cmd === "join") {
    const groupId = rest[0];
    socket.emit("join-group", groupId);
  } else if (cmd === "leave") {
    const groupId = rest[0];
    socket.emit("leave-group", groupId);
  } else if (cmd === "check") {
    const checkUser = rest[0];
    socket.emit("check-user-status", checkUser, (data) => {
      if (data.found) {
        console.log(`\nUser ${checkUser} is ${data.isOnline ? "Online" : `Offline  and Last seen at : ${data.lastSeen}`}.`);
      } else {
        console.log(`\nUser ${checkUser} not found.`);
      }
    });
  } 
  else if(cmd === "get"){
    socket.emit("get-online-users",(users)=>{
        console.log(`Online Users : ${users}`);
    })
  }
  else if (cmd === "exit") {
    rl.close();
    socket.disconnect();
    process.exit(0);
  } else {
    console.log("Invalid command\n");
    help();
  }

  rl.prompt();
});

rl.on("close", () => {
  socket.disconnect();
  rl.close();
  process.exit(0);
});

socket.on("success", (msg) => {
  console.log(`\nSuccess :: ${msg}\n`);
});

socket.on("get-unreadMessages", (messages) => {
  console.log(`\nunread Messages : ${messages.toString()}`);
});


socket.on("error", (msg) => {
  console.log(`\nError :: ${msg}\n`);
});

socket.on("info", (msg) => {
  console.log(`\n ${msg}\n`);
});

socket.on("get-online-users",(users)=>{
    console.log(`\n Online Users : ${users}`);
})

socket.on("receive-message", (data) => {
  process.stdout.clearLine();
  process.stdout.cursorTo(0);
  console.log(
    data.isGroupMessage ?
       `[Group ${data.name}] ${data.from}: ${data.message}\n`
      : `${data.from}: ${data.message}\n`
  );
  rl.prompt(true);
});
