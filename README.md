<div align="center">

# FinTrack

### Personal Finance Management & Analytics Platform

A full-stack web application to manage income, expenses, budgets, and savings goals through an interactive financial dashboard.

<br>

<a href="https://fintrack-81.netlify.app/">
  <img src="https://img.shields.io/badge/Live_Demo-Explore_FinTrack-00C7B7?style=for-the-badge&logo=netlify&logoColor=white" alt="Live Demo">
</a>

<br><br>

**Python · Flask · JavaScript · MySQL**

</div>

---

## Overview

**FinTrack** is a full-stack personal finance management platform designed to help users organize their financial activities and gain better insights into their spending habits.

It provides a centralized interface to track income and expenses, manage budgets, monitor savings goals, and analyze financial trends through interactive visualizations.

The project combines a responsive frontend, a Python Flask backend, REST API communication, and a MySQL database to demonstrate practical full-stack application development.

## Key Features

- **Financial Dashboard:** View financial summaries and an overview of personal finances.
- **Transaction Management:** Create, view, update, and delete income and expense records.
- **Budget Management:** Set budgets and monitor spending utilization.
- **Financial Analytics:** Explore category-wise expenses and monthly financial trends through interactive charts.
- **Savings Goals:** Create savings targets, record contributions, and track progress.
- **Financial Reports:** Review summarized financial information.
- **User Authentication:** Registration, login, password hashing, and session management.
- **Account Settings:** Manage profile information and supported application preferences.

## Application Screenshots

### Dashboard

<img src="screenshots/dashboard.png" alt="FinTrack Dashboard" width="100%">

### Financial Management

<table>
<tr>
<td width="50%">
<img src="screenshots/transactions.png" alt="Transaction Management" width="100%">
<p align="center"><b>Transactions</b></p>
</td>
<td width="50%">
<img src="screenshots/budgets.png" alt="Budget Management" width="100%">
<p align="center"><b>Budgets</b></p>
</td>
</tr>
<tr>
<td width="50%">
<img src="screenshots/analytics.png" alt="Financial Analytics" width="100%">
<p align="center"><b>Analytics</b></p>
</td>
<td width="50%">
<img src="screenshots/savings-goals.png" alt="Savings Goals" width="100%">
<p align="center"><b>Savings Goals</b></p>
</td>
</tr>
</table>

### Authentication & Settings

<table>
<tr>
<td width="50%">
<img src="screenshots/login.png" alt="Login Page" width="100%">
<p align="center"><b>Login</b></p>
</td>
<td width="50%">
<img src="screenshots/register.png" alt="Registration Page" width="100%">
<p align="center"><b>Registration</b></p>
</td>
</tr>
</table>

<img src="screenshots/settings.png" alt="Account Settings" width="100%">

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python, Flask |
| API Communication | Flask REST APIs, JSON |
| Database | MySQL |
| ORM | Flask-SQLAlchemy |
| Database Connectivity | PyMySQL |
| Authentication | Flask-Bcrypt, Flask Sessions |
| Cross-Origin Communication | Flask-CORS |
| Data Visualization | Chart.js |
| Version Control | Git, GitHub |
| Deployment | Netlify, Render |

## System Architecture

FinTrack follows a **layered client-server architecture** that separates presentation, application processing, and data management.

```text
                         USER
                           |
                           v
        +----------------------------------+
        |         PRESENTATION LAYER       |
        |                                  |
        |          HTML5 / CSS3            |
        |          JavaScript              |
        |          Chart.js                |
        |                                  |
        |       Interface & Visuals        |
        +----------------------------------+
                           |
                           | HTTP Requests
                           | REST API / JSON
                           v
        +----------------------------------+
        |         APPLICATION LAYER        |
        |                                  |
        |            Python Flask          |
        |                                  |
        |   +--------------------------+   |
        |   |       Route Modules      |   |
        |   |                          |   |
        |   | Authentication           |   |
        |   | Transactions             |   |
        |   | Budgets                  |   |
        |   | Savings Goals            |   |
        |   +--------------------------+   |
        |                |                 |
        |   +--------------------------+   |
        |   | Request Processing &     |   |
        |   | Application Logic        |   |
        |   +--------------------------+   |
        |                |                 |
        |   +--------------------------+   |
        |   | Flask-SQLAlchemy ORM     |   |
        |   +--------------------------+   |
        +----------------------------------+
                           |
                           | Database Operations
                           v
        +----------------------------------+
        |            DATA LAYER            |
        |                                  |
        |              MySQL               |
        |                                  |
        |   Users                          |
        |   Transactions                   |
        |   Budgets                        |
        |   Savings Goals                  |
        +----------------------------------+
```

### Architecture Components

- **Presentation Layer:** Displays application pages, handles user interactions, and presents financial information through charts.
- **Application Layer:** Flask handles API requests, authentication, application logic, and communication with the database.
- **Data Layer:** MySQL stores application data, while Flask-SQLAlchemy manages ORM-based database operations.

### Application Request Flow

1. The user interacts with the frontend.
2. JavaScript sends an HTTP request to the Flask backend.
3. Flask processes the request and executes the required application logic.
4. SQLAlchemy communicates with MySQL when database operations are required.
5. Flask returns the response to the frontend, typically in JSON format.
6. JavaScript updates the interface with the returned information.

## Project Structure

```text
FinTrack/
│
├── backend/
│   ├── app.py
│   ├── config.py
│   │
│   ├── database/
│   │   └── db.py
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── transaction.py
│   │   ├── budget.py
│   │   └── goal.py
│   │
│   └── routes/
│       ├── __init__.py
│       ├── auth.py
│       ├── transactions.py
│       ├── budgets.py
│       └── goals.py
│
├── frontend/
│   ├── index.html
│   │
│   ├── assets/
│   │   ├── css/
│   │   │   ├── style.css
│   │   │   └── responsive.css
│   │   │
│   │   └── js/
│   │       ├── main.js
│   │       ├── auth.js
│   │       ├── auth-guard.js
│   │       ├── dashboard.js
│   │       ├── transactions.js
│   │       ├── budgets.js
│   │       ├── goals.js
│   │       ├── charts.js
│   │       ├── reports.js
│   │       ├── settings.js
│   │       └── logout.js
│   │
│   └── pages/
│       ├── login.html
│       ├── register.html
│       ├── dashboard.html
│       ├── transactions.html
│       ├── budgets.html
│       ├── analytics.html
│       ├── goals.html
│       ├── reports.html
│       └── settings.html
│
├── screenshots/
├── .gitignore
└── README.md
```

## Database Design

FinTrack uses **MySQL** for persistent data storage and Flask-SQLAlchemy for object-relational mapping.

| Model | Responsibility |
|---|---|
| User | User account information |
| Transaction | Income and expense records |
| Budget | Budget information |
| Goal | Savings targets and progress |

## Security

- Password hashing using Flask-Bcrypt.
- Session-based user authentication.
- Protected backend operations.
- HTTPOnly and SameSite cookie configuration.
- CORS configuration for frontend-backend communication.
- Environment-based configuration for sensitive application settings.

## Installation & Setup

### Prerequisites

- Python 3.x
- MySQL Server and MySQL Workbench
- Git
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone https://github.com/rohithreddy5577/FinTrack.git
cd FinTrack
```

### 2. Create and Activate a Virtual Environment

```bash
cd backend
python -m venv venv
```

Activate on Windows:

```bash
venv\Scripts\activate
```

### 3. Install Dependencies

Install the required packages:

```bash
pip install Flask Flask-SQLAlchemy Flask-CORS PyMySQL python-dotenv Flask-Bcrypt
```

### 4. Configure the MySQL Database

Create the database using MySQL Workbench:

```sql
CREATE DATABASE fintrack_db;
```

### 5. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

Example configuration:

```env
SECRET_KEY=your_secret_key
DATABASE_URL=mysql+pymysql://username:password@localhost/fintrack_db
```

Use the variable names expected by `config.py` and replace the example credentials with your own MySQL configuration.

**Important:** Never commit your `.env` file or expose database credentials and secret keys.

### 6. Run the Backend

```bash
python app.py
```

The local Flask backend runs at:

```text
http://127.0.0.1:5000
```

### 7. Launch the Frontend

Open the `frontend/index.html` file using the VS Code Live Server extension.

Make sure the frontend API configuration points to your local Flask backend.

## Deployment

The application components are hosted separately.

| Component | Platform |
|---|---|
| Frontend | Netlify |
| Backend | Render |
| Database | MySQL |
| Source Control | GitHub |

The frontend communicates with the deployed Flask backend through the configured API endpoint.

**Live Application:** [Explore FinTrack](https://fintrack-81.netlify.app/)

## Project Status

**Core Development Completed | Integration Verified | Deployment Ready**

## Future Enhancements

- PDF and Excel financial report exports.
- Recurring transaction management.
- Advanced financial insights.
- Automated budget notifications.
- Expanded analytics and automated testing.

## Developer

**Tella Rohith**

B.Tech – Computer Science and Engineering (AI & ML)

- **GitHub:** [rohithreddy5577](https://github.com/rohithreddy5577)
- **LinkedIn:** [Rohith Reddy](https://www.linkedin.com/in/rohith-reddy-3b263742a/)
- **Email:** [rohithreddy3243@gmail.com](mailto:rohithreddy3243@gmail.com)

---

<div align="center">

### FinTrack

**Manage. Monitor. Understand Your Finances.**

</div>