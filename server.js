
import express from "express";
import { Server } from "socket.io";
import http from "http";
import mongoose from "mongoose";
import { User, Message, Conversation, UnreadMessages } from "./models.js";

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });

const onlineUsers = new Map(); // userId => socket

function handleSocketConnection(io) {
  io.on("connection", (socket) => {
    let currentUser = null;

    // Register user
    socket.on("register", async (username) => {
      try {
        let user = await User.findOne({ username });
        if (!user) {
          user = new User({ username });
          await user.save();
        }
        currentUser = user;
        onlineUsers.set(user._id.toString(), socket);
        user.isOnline = true;
        user.lastSeen = new Date();
        await user.save();
        
        socket.emit("success", `Registered as ${user.username} with UserID : ${user._id}`);
        // const unreadMessages = await UnreadMessages.find({ recieverId : user._id});
        // socket.emit("get-unreadMessages", unreadMessages);
        // Array.from(onlineUsers.values()).forEach((socket)=>{
        //     io.to(socket.id).emit("get-online-users",onlineUsers.keys());
        // })
      } catch (err) {
        console.error(err);
        socket.emit("error", "Registration failed");
      }
    });

    // for both private and group
    socket.on("create-conversation", async ({ name, members, isGroup }) => {  
      if (!currentUser) return socket.emit("error", "Not registered");

      try {
        if (!Array.isArray(members) || members.length === 0) {
          return socket.emit("error", "Members required");
        }

        const uniqueMembers = [...new Set([...members, currentUser._id.toString()])];

        let conversation = null;

        // Check if private conversation exists
        if (!isGroup && uniqueMembers.length === 2) {
          conversation = await Conversation.findOne({
            isGroup: false,
            members: { $all : uniqueMembers, $size: 2 },
          });
        }

        // Check if group exist 
        if (isGroup) {
          conversation = await Conversation.findOne({ name, isGroup: true });
        }

        // Return existing conversationId
        if (conversation) {
          return socket.emit("success", `Conversation id is : ${conversation._id.toString()}`);
        }

        // Create new conversation
        const newConversation = new Conversation({
          name: isGroup ? name : undefined,
          isGroup,
          members: uniqueMembers,
          admins: isGroup ? [currentUser._id] : [],
          createdBy: currentUser._id,
        });

        await newConversation.save();

        if (isGroup) socket.join(newConversation._id.toString());

        socket.emit("success", `Conversation id is : ${newConversation._id.toString()}`);

      } catch (err) {
        console.error(err);
        socket.emit("error", "Failed to create conversation");
      }
    });


    // Send message with persistence
    socket.on("send-message", async ({ conversationId, message, type = "text", fileUrl = null }) => {
      if (!currentUser) return socket.emit("error", "Not registered");
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.members.includes(currentUser._id)) {
          return socket.emit("error", "Invalid conversation");
        }

        const msg = new Message({
          sender: currentUser._id,
          conversationId,
          content: message,
          type,
          fileUrl,
        });
        await msg.save();

        conversation.lastMessage = msg._id;
        await conversation.save();

        for (const memberId of conversation.members) {
          const memberSocket = onlineUsers.get(memberId.toString());
          if (memberId.toString() !== currentUser._id.toString()) {
            if(memberSocket){
                memberSocket.emit("receive-message", {
                    name : conversation.name,
                    conversationId,
                    from: currentUser.username,
                    message,
                    type,
                    fileUrl,
                    isGroupMessage : conversation.isGroup,
                });
            }
            // else{
            //     await new UnreadMessages({
            //         recieverId : memberId,
            //         messageId : msg._id
            //     }).save();
            // }
          }
        }
      } catch (err) {
        console.error(err);
        socket.emit("error", "Message failed");
      }
    });

    socket.on("join-group", async (conversationId) => {
        if (!currentUser) return socket.emit("error", "Not registered");

        try {
            const conversation = await Conversation.findById(conversationId);
            if (!conversation || !conversation.isGroup) {
            return socket.emit("error", "Group not found");
            }

            if (!conversation.members.includes(currentUser._id)) {
            conversation.members.push(currentUser._id);
            await conversation.save();
            }

            socket.join(conversationId);
            socket.emit("success", `Joined group ${conversation.name || conversationId} successfully`);
        } catch (err) {
            console.error(err);
            socket.emit("error", "Failed to join group");
        }
        });

    socket.on("leave-group", async (conversationId) => {
        if (!currentUser) return socket.emit("error", "Not registered");

        try {
            const conversation = await Conversation.findById(conversationId);
            if (!conversation || !conversation.isGroup) {
            return socket.emit("error", "Group not found");
            }

            conversation.members = conversation.members.filter(
            (id) => id.toString() !== currentUser._id.toString()
            );
            await conversation.save();

            socket.leave(conversationId);
            socket.emit("success", `Left group ${conversation.name || conversationId} successfully`);
        } catch (err) {
            console.error(err);
            socket.emit("error", "Failed to leave group");
        }
    });



    // Check user online status
    socket.on("check-user-status", async (userId, callback) => {
      const user = await User.findOne({ _id: userId });
      if (!user) return callback({ found: false });

      const isOnline = onlineUsers.has(user._id.toString());
      callback({
        found: true,
        isOnline,
        lastSeen: user.lastSeen,
      });
    });

    socket.on("get-online-users",(callback)=>{
        callback(Array.from(onlineUsers.keys()));
    })

    // Disconnect handler
    socket.on("disconnect", async () => {
      if (currentUser) {
        onlineUsers.delete(currentUser._id.toString());
        await User.findByIdAndUpdate(currentUser._id, {
          isOnline: false,
          lastSeen: new Date(),
        });
      }
    });
  });
}

const dbName = "chatDB";
const url = `mongodb://localhost:27017/${dbName}`;
const port = 8080;

mongoose
  .connect(url)
  .then(() => {
    console.log("Connected to MongoDB successfully");
    handleSocketConnection(io);
    httpServer.listen(port, () => console.log(`Server started on port ${port}`));
  })
  .catch(() => {
    console.log("MongoDB connection failed");
  });

app.get("/", (req, res) => {
  res.send("Chat app is running");
});

app.get("/all-chats/:userId", async(req,res)=>{
    
    const {userId }= req.params;
    if(!userId){
        res.status(400).send("Invalid User Id");
    }
    const conversations = await Conversation.find({
        members : { $elementMatch : {userId}}
    }).populate("lastMessage","content");

    res.status(200).send(conversations);
})



