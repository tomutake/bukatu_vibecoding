# Web Application Design Plan: Ollama Chat with Markdown Export and Question Suggestion

## 1. Overview

This document outlines the design for a web application that allows users to chat with an Ollama-powered language model. The application will feature the ability to save conversations in Markdown format and will proactively suggest the next user question based on the current context of the conversation.

## 2. Technology Stack

*   **Backend:** Python
    *   **Framework:** FastAPI
    *   **Ollama Interaction:** `ollama` Python library (or direct HTTP requests)
*   **Frontend:**
    *   HTML
    *   CSS
    *   JavaScript (vanilla)
*   **Templating:** Jinja2 (included with FastAPI)

## 3. Project Structure

```
.
├── .gitignore
├── main.py                 # Main FastAPI application
├── pyproject.toml
├── README.md
├── plan.md                 # This design document
├── requirements.txt        # Python dependencies
├── static/
│   ├── script.js           # Frontend JavaScript logic
│   └── style.css           # CSS for styling
└── templates/
    └── index.html          # Main HTML page
```

## 4. Backend Design (FastAPI)

The backend will be a single `main.py` file exposing a REST API for the frontend.

### API Endpoints

#### `GET /`

*   **Description:** Serves the main web page (`index.html`).
*   **Response:** An HTML response rendering the `templates/index.html` file.

#### `POST /api/chat`

*   **Description:** Handles the user's chat message and gets a response from Ollama.
*   **Request Body:**
    ```json
    {
      "message": "User's current message",
      "history": [
        {"role": "user", "content": "Previous message"},
        {"role": "assistant", "content": "Previous response"}
      ]
    }
    ```
*   **Processing:**
    1.  Appends the new user message to the history.
    2.  Sends the entire history to the Ollama model.
    3.  Receives the response from Ollama.
*   **Response Body:**
    ```json
    {
      "reply": "Ollama's response"
    }
    ```

#### `POST /api/suggest`

*   **Description:** Generates suggested next questions based on the conversation history.
*   **Request Body:**
    ```json
    {
      "history": [
        {"role": "user", "content": "A message"},
        {"role": "assistant", "content": "A response"},
        ...
      ]
    }
    ```
*   **Processing:**
    1.  Creates a special prompt for the Ollama model, instructing it to act as a question suggester.
    2.  The prompt will include the conversation history and ask for 3 potential next questions a user might ask.
    3.  Parses the model's response to extract the suggested questions.
*   **Response Body:**
    ```json
    {
      "suggestions": [
        "Suggested question 1?",
        "Suggested question 2?",
        "Suggested question 3?"
      ]
    }
    ```

#### `POST /api/save`

*   **Description:** Saves the full conversation history as a Markdown file on the server.
*   **Request Body:**
    ```json
    {
      "history": [
        {"role": "user", "content": "A message"},
        {"role": "assistant", "content": "A response"},
        ...
      ]
    }
    ```
*   **Processing:**
    1.  Formats the history into a Markdown string.
    2.  Generates a unique filename (e.g., using a timestamp).
    3.  Saves the string to a file (e.g., `conversation_YYYYMMDD_HHMMSS.md`).
*   **Response Body:**
    ```json
    {
      "status": "success",
      "filename": "conversation_YYYYMMDD_HHMMSS.md"
    }
    ```

## 5. Frontend Design

The frontend will be a single-page interface.

### `index.html` (Structure)

*   A main container for the chat history (`<div id="chat-history">`).
*   A form for user input containing:
    *   A text input area (`<textarea id="message-input">`).
    *   A send button (`<button id="send-button">`).
*   A container for suggested questions (`<div id="suggestions">`).
*   A "Save Conversation" button (`<button id="save-button">`).

### `style.css` (Styling)

*   Basic chat bubble styling to distinguish between user and assistant messages.
*   Modern, clean layout for input elements and buttons.
*   Responsive design to work on different screen sizes.

### `script.js` (Logic)

*   **State Management:** A JavaScript array will hold the current conversation history.
*   **Event Handling:**
    *   Listen for clicks on the "Send" button and the "Enter" key in the textarea.
    *   Listen for clicks on the "Save" button.
    *   Listen for clicks on the dynamically generated suggestion buttons.
*   **Functions:**
    *   `displayMessage(role, content)`: Adds a new message bubble to the chat history UI.
    *   `sendMessage()`:
        1.  Gets the user's message from the input.
        2.  Adds the message to the local history array and displays it.
        3.  Shows a loading indicator.
        4.  Makes a `fetch` `POST` request to `/api/chat`.
        5.  On response, adds the assistant's message to the history and displays it.
        6.  Calls `fetchSuggestions()`.
    *   `fetchSuggestions()`:
        1.  Makes a `fetch` `POST` request to `/api/suggest` with the current history.
        2.  On response, clears the old suggestions and renders new suggestion buttons in the UI.
    *   `saveConversation()`:
        1.  Makes a `fetch` `POST` request to `/api/save` with the current history.
        2.  Displays a confirmation message to the user.
    *   `handleSuggestionClick(question)`:
        1.  Sets the clicked question as the value of the message input.
        2.  Calls `sendMessage()`.

## 6. Implementation Steps

1.  **Setup Environment:**
    *   Create the project directory and file structure as outlined above.
    *   Initialize a Python virtual environment.
    *   Install FastAPI, Uvicorn, and Ollama libraries (`pip install fastapi uvicorn ollama`).

2.  **Backend Development:**
    *   Implement the `main.py` file with the FastAPI application instance.
    *   Create the `GET /` endpoint to serve `index.html`.
    *   Implement the `/api/chat`, `/api/suggest`, and `/api/save` endpoints with their respective logic.

3.  **Frontend Development:**
    *   Create the basic `index.html` structure.
    *   Write the initial CSS in `style.css` for a basic layout.
    *   Implement the core JavaScript logic in `script.js` to send a message and display a response.

4.  **Integration and Feature Implementation:**
    *   Connect the frontend to the backend endpoints.
    *   Implement the question suggestion feature.
    *   Implement the conversation saving feature.

5.  **Refinement:**
    *   Refine the CSS to improve the user experience.
    *   Add error handling for API requests.
    *   Add loading indicators to provide user feedback.
