import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true },
  isOnline: { type: Boolean, default: false },
  lastSeen: Date
}, { timestamps: true });


const messageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  content: String,
  type: { type: String, enum: ['text', 'image'], default: 'text' },
  fileUrl: String,
  seen : { type : Boolean , default : false}
}, { timestamps: true });


const conversationSchema = new mongoose.Schema({
  name: String, // for groups
  isGroup: { type: Boolean, default: false },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], 
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' }
}, { timestamps: true });

const unReadMessagesSchema = new mongoose.Schema({
    recieverId : {type : mongoose.Schema.Types.ObjectId ,  ref : "User"},
    messageId : {type : mongoose.Schema.Types.ObjectId ,  ref : "Message"}
}, { timestamps: true });
export const UnreadMessages = mongoose.model("UnreadMessages" , unReadMessagesSchema);

export const User = mongoose.model('User', userSchema);

export const Conversation = mongoose.model('Conversation', conversationSchema);

export const Message = mongoose.model('Message', messageSchema);
