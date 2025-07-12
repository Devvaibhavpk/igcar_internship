# IGCAR Soil Radioactivity Prediction

This project is a full-stack web application designed to predict the district in Tamil Nadu, India, based on soil radioactivity measurements. It utilizes machine learning models to provide predictions through a web interface.

## Features

*   **Backend API:** A robust backend built with FastAPI that serves machine learning models for prediction.
*   **Machine Learning Models:** Utilizes both K-Nearest Neighbors (KNN) and Artificial Neural Network (ANN) models for prediction.
*   **Interactive Frontend:** A user-friendly web interface built with Next.js and React for submitting data and viewing predictions.
*   **Data Analysis:** The frontend includes features for data analysis and visualization.

## Tech Stack

*   **Backend:** Python, FastAPI, scikit-learn, pandas, numpy
*   **Frontend:** TypeScript, Next.js, React, Tailwind CSS, Recharts
*   **Machine Learning:** Jupyter Notebook, scikit-learn

## Setup and Installation

### Prerequisites

*   Python 3.8+
*   Node.js 18+
*   Poetry (for Python package management)
*   npm or yarn (for Node.js package management)

### Backend Setup

1.  **Navigate to the backend directory:**
    ```bash
    cd backend
    ```

2.  **Create a virtual environment and install dependencies:**
    ```bash
    python -m venv venv
    source venv/bin/activate  # On Windows, use `venv\Scripts\activate`
    pip install -r requirements.txt
    ```

### Frontend Setup

1.  **Navigate to the frontend directory:**
    ```bash
    cd frontend/igcar-soil-project
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

## Running the Application

### Backend

To run the backend server, execute the following command from the `backend` directory:

```bash
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`.

### Frontend

To run the frontend development server, execute the following command from the `frontend/igcar-soil-project` directory:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

## API Endpoints

The backend API provides the following endpoints:

*   `GET /`: Returns a welcome message and a list of available endpoints.
*   `GET /health`: Returns the health status of the API.
*   `GET /models/info`: Provides information about the loaded machine learning models.
*   `POST /predict/knn`: Predicts the district using the KNN model.
*   `POST /predict/ann`: Predicts the district using the ANN model.
*   `POST /predict/both`: Predicts the district using both KNN and ANN models.
*   `POST /predict/batch`: Predicts the districts for a batch of samples.
