
import { useState } from "react";
import {
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  ChevronDown
} from "lucide-react";

import "./Chatbot.css";

const faqData = [
  {
    question: "What is MoveEase?",
    answer:
      "MoveEase is a smart home relocation platform that helps you move your household items safely and easily."
  },
  {
    question: "What packages are available?",
    answer:
      "We offer three packages: Family Package, Bachelor Package, and Student Package. You can choose according to your moving needs."
  },
  {
    question: "Which vehicles are available?",
    answer:
      "We provide Mini Van, Pickup Truck, Medium Truck, and Large Truck options."
  },
  {
    question: "How is the moving cost calculated?",
    answer:
      "Moving cost depends on your selected vehicle, distance, number of floors, workers, and additional services."
  },
  {
    question: "How can I book a move?",
    answer:
      "Select your package, vehicle, services, and provide your pickup address, destination, and moving date through the booking form."
  },
  {
    question: "How does payment work?",
    answer:
      "You need to pay 20% of the estimated cost in advance through bKash. The remaining 80% is paid in cash after relocation."
  },
  {
    question: "How can I pay through bKash?",
    answer:
      "Send the advance amount to the bKash number shown in the booking form. Then enter your sender number and Transaction ID to submit your booking request."
  },
  {
    question: "Can I customize my moving service?",
    answer:
      "Yes! You can select additional services such as packing, unpacking, loading, and unloading according to your needs."
  },
  {
    question: "Where is MoveEase available?",
    answer:
      "Currently, MoveEase focuses on providing relocation services in Sylhet."
  },
  {
    question: "How can I contact MoveEase?",
    answer:
      "You can use the booking form on our website to submit your moving request."
  }
];

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      type: "bot",
      text: "Hello! 👋 Welcome to MoveEase. How can I help you today?"
    }
  ]);

  const [input, setInput] = useState("");

  const sendMessage = (text) => {
    const question = text.trim();

    if (!question) return;

    const userMessage = {
      type: "user",
      text: question
    };

    const matchedFaq = faqData.find(
      (faq) =>
        faq.question.toLowerCase() === question.toLowerCase()
    );

    const botMessage = {
      type: "bot",
      text: matchedFaq
        ? matchedFaq.answer
        : "Sorry, I couldn't find an answer to that question. Please choose one of the FAQ questions below."
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
      botMessage
    ]);

    setInput("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="chatbot-container">
      {isOpen && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">
                <Bot size={23} />
              </div>

              <div>
                <h3>MoveEase Assistant</h3>
                <span>Frequently Asked Questions</span>
              </div>
            </div>

            <button
              className="chatbot-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              <X size={21} />
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`chat-message ${message.type}`}
              >
                <div className="message-avatar">
                  {message.type === "bot" ? (
                    <Bot size={17} />
                  ) : (
                    <User size={17} />
                  )}
                </div>

                <div className="message-text">
                  {message.text}
                </div>
              </div>
            ))}

            <div className="faq-section">
              <p>Frequently Asked Questions</p>

              {faqData.map((faq, index) => (
                <button
                  key={index}
                  className="faq-button"
                  onClick={() => sendMessage(faq.question)}
                >
                  {faq.question}
                </button>
              ))}
            </div>
          </div>

          <form
            className="chatbot-input-area"
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              placeholder="Type a question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />

            <button type="submit" aria-label="Send message">
              <Send size={19} />
            </button>
          </form>
        </div>
      )}

      <button
        className="chatbot-toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close chatbot" : "Open chatbot"}
      >
        {isOpen ? (
          <ChevronDown size={27} />
        ) : (
          <MessageCircle size={27} />
        )}
      </button>
    </div>
  );
}

export default Chatbot;
