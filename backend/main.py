from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pickle
import numpy as np
import pandas as pd
from typing import List, Dict, Any
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Radioactive Elements Prediction API",
    description="API to predict Tamil Nadu districts based on radioactive measurements",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load models and preprocessors
import pickle
import numpy as np
import os
import joblib
import sys

# Global variables to track model availability
knn_model = None
ann_model = None
scaler = None
label_encoder = None

# Flag to track whether ANN model is available
ANN_MODEL_AVAILABLE = False

# Create safer loading functions that handle compatibility issues
def load_model_safely(file_path, required=True):
    """Load a model with fallback methods to handle version incompatibilities"""
    if not os.path.exists(file_path):
        error_msg = f"File not found: {file_path}"
        logger.error(error_msg)
        if required:
            raise FileNotFoundError(error_msg)
        return None
        
    # Try multiple methods to load the model
    methods = [
        # Method 1: Use joblib
        lambda: joblib.load(file_path),
        # Method 2: Use pickle
        lambda: pickle.load(open(file_path, 'rb'))
    ]
    
    # Try each method
    last_error = None
    for method in methods:
        try:
            return method()
        except Exception as e:
            last_error = e
            logger.warning(f"Error loading model: {str(e)}. Trying next method...")
    
    # If we get here, all methods failed
    error_msg = f"Failed to load model {file_path}: {last_error}"
    logger.error(error_msg)
    if required:
        raise Exception(error_msg)
    return None

# Load required models and preprocessors
try:
    # These models are required for the API to function
    knn_model = load_model_safely("district_knn_model.pkl", required=True)
    scaler = load_model_safely("scaler.pkl", required=True)
    label_encoder = load_model_safely("label_encoder.pkl", required=True)
    
    # Try to load ANN model, but don't fail if it's not available
    try:
        ann_model = load_model_safely("district_ann_model.pkl", required=False)
        if ann_model is not None:
            ANN_MODEL_AVAILABLE = True
            logger.info("ANN model loaded successfully")
        else:
            logger.warning("ANN model could not be loaded - ANN endpoints will be disabled")
    except Exception as e:
        logger.warning(f"ANN model loading failed: {e} - ANN endpoints will be disabled")
    
    logger.info("Required models and preprocessors loaded successfully")
    
except Exception as e:
    logger.error(f"Critical model loading error: {e}")
    raise Exception(f"Failed to load required models: {e}")

# Define input schema
class RadioactiveData(BaseModel):
    station: str
    lat: float
    lon: float
    k_40: float
    u_238: float
    th_232: float
    absorbed_dose_rate: float
    annual_effective_dose: float
    radium_equivalent_dose: float
    external_hazard_index: float
    internal_hazard_index: float
    annual_gonadal_dose_rate: float
    indoor_annual_effective_dose: float
    outdoor_annual_effective_dose: float

# Define response schema
class PredictionResponse(BaseModel):
    predicted_district: str
    confidence_scores: Dict[str, float]
    model_used: str
    input_data: Dict[str, Any]

@app.get("/")
async def root():
    return {
        "message": "Radioactive Elements Prediction API",
        "version": "1.0.0",
        "available_endpoints": [
            "/predict/knn",
            "/predict/ann",
            "/predict/both",
            "/health",
            "/models/info"
        ]
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "models_loaded": True}

@app.get("/models/info")
async def get_models_info():
    """Get information about loaded models"""
    return {
        "available_models": ["KNN"],
        "districts": label_encoder.classes_.tolist(),
        "features_required": [
            "station", "lat", "lon", "k_40", "u_238", "th_232",
            "absorbed_dose_rate", "annual_effective_dose", "radium_equivalent_dose",
            "external_hazard_index", "internal_hazard_index", "annual_gonadal_dose_rate",
            "indoor_annual_effective_dose", "outdoor_annual_effective_dose"
        ]
    }

def prepare_input_data(data: RadioactiveData) -> np.ndarray:
    """Prepare input data for model prediction"""
    # Create feature array in the same order as training
    features = np.array([
        data.station,  # This will be encoded if needed
        data.lat,
        data.lon,
        data.k_40,
        data.u_238,
        data.th_232,
        data.absorbed_dose_rate,
        data.annual_effective_dose,
        data.radium_equivalent_dose,
        data.external_hazard_index,
        data.internal_hazard_index,
        data.annual_gonadal_dose_rate,
        data.indoor_annual_effective_dose,
        data.outdoor_annual_effective_dose
    ]).reshape(1, -1)
    
    # For station, we'll use a simple encoding or exclude it
    # Since we don't have the station encoder, we'll exclude it for now
    features_numeric = np.array([
        data.lat,
        data.lon,
        data.k_40,
        data.u_238,
        data.th_232,
        data.absorbed_dose_rate,
        data.annual_effective_dose,
        data.radium_equivalent_dose,
        data.external_hazard_index,
        data.internal_hazard_index,
        data.annual_gonadal_dose_rate,
        data.indoor_annual_effective_dose,
        data.outdoor_annual_effective_dose
    ]).reshape(1, -1)
    
    # Standardize the features
    features_scaled = scaler.transform(features_numeric)
    
    return features_scaled

@app.post("/predict/knn", response_model=PredictionResponse)
async def predict_with_knn(data: RadioactiveData):
    """Predict district using KNN model"""
    try:
        # Prepare input data
        input_features = prepare_input_data(data)
        
        # Make prediction
        prediction = knn_model.predict(input_features)[0]
        prediction_proba = knn_model.predict_proba(input_features)[0]
        
        # Get district name
        district_name = label_encoder.inverse_transform([prediction])[0]
        
        # Create confidence scores
        confidence_scores = {
            label_encoder.inverse_transform([i])[0]: float(prob)
            for i, prob in enumerate(prediction_proba)
        }
        
        return PredictionResponse(
            predicted_district=district_name,
            confidence_scores=confidence_scores,
            model_used="KNN",
            input_data=data.dict()
        )
        
    except Exception as e:
        logger.error(f"KNN prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/predict/ann", response_model=PredictionResponse)
async def predict_with_ann(data: RadioactiveData):
    """Predict district using ANN model"""
    # Check if ANN model is available
    if not ANN_MODEL_AVAILABLE or ann_model is None:
        raise HTTPException(
            status_code=503, 
            detail="ANN model is not available. This could be due to compatibility issues with the model file."
        )
        
    try:
        # Prepare input data
        input_features = prepare_input_data(data)
        
        # Make prediction
        prediction = ann_model.predict(input_features)[0]
        prediction_proba = ann_model.predict_proba(input_features)[0]
        
        # Get district name
        district_name = label_encoder.inverse_transform([prediction])[0]
        
        # Create confidence scores
        confidence_scores = {
            label_encoder.inverse_transform([i])[0]: float(prob)
            for i, prob in enumerate(prediction_proba)
        }
        
        return PredictionResponse(
            predicted_district=district_name,
            confidence_scores=confidence_scores,
            model_used="ANN",
            input_data=data.dict()
        )
        
    except Exception as e:
        logger.error(f"ANN prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/predict/both")
async def predict_with_both_models(data: RadioactiveData):
    """Predict district using both KNN and ANN models (if available)"""
    try:
        # Get KNN prediction (always available)
        knn_result = await predict_with_knn(data)
        
        # Check if ANN model is available
        if ANN_MODEL_AVAILABLE and ann_model is not None:
            try:
                ann_result = await predict_with_ann(data)
                return {
                    "knn_prediction": knn_result,
                    "ann_prediction": ann_result,
                    "input_data": data.dict(),
                    "models_used": ["KNN", "ANN"]
                }
            except Exception as e:
                logger.warning(f"ANN prediction failed in both endpoint: {e}")
                # Continue with just KNN if ANN fails
                pass
        
        # Return only KNN if ANN not available
        return {
            "knn_prediction": knn_result,
            "input_data": data.dict(),
            "models_used": ["KNN"],
            "note": "ANN model is not available due to compatibility issues. Only KNN predictions are provided."
        }
        
    except Exception as e:
        logger.error(f"Both models prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/predict/batch")
async def predict_batch(data_list: List[RadioactiveData]):
    """Predict districts for multiple samples"""
    try:
        results = []
        for data in data_list:
            knn_result = await predict_with_knn(data)
            results.append(knn_result)
        
        return {"predictions": results, "count": len(results)}
        
    except Exception as e:
        logger.error(f"Batch prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Batch prediction failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)