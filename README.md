# BigQuery Release Notes Dashboard

A premium, interactive web dashboard designed to track, categorize, search, and share Google Cloud BigQuery release notes in real time. 

This application fetches the official XML Atom feed, processes updates into discrete classification cards, and provides a sleek, responsive interface for users to browse changes and compose social media updates.

## 🚀 Key Features

*   **Real-time RSS Parsing:** Dynamically fetches and resolves update entries from the official Google Cloud BigQuery XML feed.
*   **Intelligent Categorization:** Automatically processes HTML entries to segment updates into **Features**, **Changes**, **Fixes**, **Issues**, or **Deprecated** categories.
*   **Interactive Analytics:** A top stats banner aggregates counts of all update types and functions as a quick-filter toggle.
*   **Clientside Search & Highlighting:** Instantly filters release notes based on search keywords (e.g., *Gemini*, *partition*, *billing*) with highlighted search term matches.
*   **Custom X (Twitter) Composer:** Includes a built-in tweet composer offering four selectable writing tones (*Standard, Exciting, Technical, Short*). It features a Twitter-accurate character counter (treating links as exactly 23 characters).
*   **Disk Caching Engine:** Automatically caches fetched updates to a local `releases_cache.json` file for 1 hour to minimize remote network latency and comply with API usage best practices.

---

## 🛠️ Technology Stack

*   **Backend:** Python 3, Flask, Requests
*   **Parsing:** BeautifulSoup4, xml.etree.ElementTree
*   **Frontend:** Vanilla HTML5, CSS3 (Modern Typography, Gradients, and Smooth Micro-animations), Javascript (ES6+)
*   **Icons:** Lucide Icons (CDN)

---

## 📂 Project Structure

```text
bq-releases-notes/
├── app.py                  # Flask application & RSS parsing logic
├── requirements.txt        # Python dependencies
├── static/
│   ├── css/
│   │   └── style.css       # Custom design system, layout, and styling
│   └── js/
│       └── app.js          # App state, rendering, filtering, and modal logic
├── templates/
│   └── index.html          # Main dashboard template
└── README.md               # Project documentation
```

---

## 💻 Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/dhruvrankoti/BigQuery-event-talks-app.git
    cd BigQuery-event-talks-app
    ```

2.  **Create and activate a virtual environment:**
    ```bash
    python -m venv .venv
    # On Windows:
    .venv\Scripts\activate
    # On macOS/Linux:
    source .venv/bin/activate
    ```

3.  **Install dependencies:**
    ```bash
    pip install -r requirements.txt
    ```

4.  **Run the Flask application:**
    ```bash
    python app.py
    ```

5.  **Access the Dashboard:**
    Open your web browser and navigate to `http://127.0.0.1:5000`.
