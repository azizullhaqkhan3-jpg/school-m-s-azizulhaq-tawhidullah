# ============================================================
# LAB 1: LINEAR REGRESSION
# Ames Housing Dataset
# ============================================================

# ============================================================
# 1. Import Libraries
# ============================================================

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score


# ============================================================
# 2. Load Dataset
# ============================================================

df = pd.read_csv("AmesHousing.csv")

print("=" * 60)
print("DATASET LOADED SUCCESSFULLY")
print("=" * 60)

print("\nFirst 5 rows:")
print(df.head())


# ============================================================
# 3. Exploratory Data Analysis
# ============================================================

print("\n" + "=" * 60)
print("EXPLORATORY DATA ANALYSIS")
print("=" * 60)

print("\nDataset Shape:")
print(df.shape)

print("\nColumn Names:")
print(df.columns.tolist())

print("\nDataset Information:")
print(df.info())

print("\nStatistical Summary:")
print(df.describe(include="all").transpose())


# ============================================================
# 4. Define Target Variable
# ============================================================

target_variable = "SalePrice"

print("\nTarget Variable:")
print(target_variable)

print("\nTarget Statistics:")
print(df[target_variable].describe())


# ============================================================
# 5. Missing Value Analysis
# ============================================================

print("\n" + "=" * 60)
print("MISSING VALUE ANALYSIS")
print("=" * 60)

missing_count = df.isnull().sum()

missing_percentage = (
    df.isnull().sum() / len(df)
) * 100

missing_summary = pd.DataFrame({
    "Missing Count": missing_count,
    "Missing Percentage": missing_percentage
})

missing_summary = missing_summary[
    missing_summary["Missing Count"] > 0
].sort_values(
    by="Missing Percentage",
    ascending=False
)

print("\nColumns with Missing Values:")
print(missing_summary)


# ============================================================
# 6. Visualize Missing Values
# ============================================================

plt.figure(figsize=(12, 7))

missing_plot = missing_summary[
    missing_summary["Missing Percentage"] > 0
]

sns.barplot(
    x=missing_plot["Missing Percentage"],
    y=missing_plot.index
)

plt.title("Missing Values by Column")
plt.xlabel("Missing Percentage (%)")
plt.ylabel("Columns")
plt.tight_layout()
plt.show()


# ============================================================
# 7. Basic Data Cleaning
# ============================================================

# Replace empty strings with NaN
df = df.replace(
    r"^\s*$",
    pd.NA,
    regex=True
)

# Remove rows where SalePrice is missing
df = df.dropna(
    subset=[target_variable]
)


# ============================================================
# 8. Separate Features and Target
# ============================================================

X = df.drop(
    columns=[target_variable]
)

y = pd.to_numeric(
    df[target_variable],
    errors="coerce"
)

# Remove invalid target values
valid_target = y.notna()

X = X.loc[valid_target]
y = y.loc[valid_target]


print("\n" + "=" * 60)
print("FEATURES AND TARGET")
print("=" * 60)

print("\nFeatures Shape:")
print(X.shape)

print("\nTarget Shape:")
print(y.shape)


# ============================================================
# 9. Identify Numerical and Categorical Features
# ============================================================

numerical_features = X.select_dtypes(
    include=["number"]
).columns.tolist()

categorical_features = X.select_dtypes(
    exclude=["number"]
).columns.tolist()

print("\nNumber of Numerical Features:")
print(len(numerical_features))

print("\nNumber of Categorical Features:")
print(len(categorical_features))


# ============================================================
# 10. Train/Test Split
# ============================================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42
)

print("\n" + "=" * 60)
print("TRAIN / TEST SPLIT")
print("=" * 60)

print("\nTraining samples:", X_train.shape[0])
print("Testing samples:", X_test.shape[0])


# ============================================================
# 11. Numerical Preprocessing Pipeline
# ============================================================

numerical_pipeline = Pipeline([
    (
        "imputer",
        SimpleImputer(
            strategy="median"
        )
    )
])


# ============================================================
# 12. Categorical Preprocessing Pipeline
# ============================================================

categorical_pipeline = Pipeline([
    (
        "imputer",
        SimpleImputer(
            strategy="constant",
            fill_value="Missing"
        )
    ),
    (
        "onehot",
        OneHotEncoder(
            handle_unknown="ignore",
            sparse_output=False
        )
    )
])


# ============================================================
# 13. Create Preprocessing Pipeline
# ============================================================

preprocessor = ColumnTransformer([
    (
        "numerical",
        numerical_pipeline,
        numerical_features
    ),
    (
        "categorical",
        categorical_pipeline,
        categorical_features
    )
])


# ============================================================
# 14. Preprocess Data
# ============================================================

X_train_processed = preprocessor.fit_transform(
    X_train
)

X_test_processed = preprocessor.transform(
    X_test
)

print("\n" + "=" * 60)
print("DATA PREPROCESSING")
print("=" * 60)

print("\nProcessed Training Shape:")
print(X_train_processed.shape)

print("\nProcessed Testing Shape:")
print(X_test_processed.shape)


# ============================================================
# 15. Train Linear Regression Model
# ============================================================

model = LinearRegression()

model.fit(
    X_train_processed,
    y_train
)

print("\n" + "=" * 60)
print("LINEAR REGRESSION MODEL TRAINED")
print("=" * 60)


# ============================================================
# 16. Make Predictions
# ============================================================

y_pred = model.predict(
    X_test_processed
)

print("\nFirst 10 Predictions:")

comparison = pd.DataFrame({
    "Actual SalePrice": y_test.values,
    "Predicted SalePrice": y_pred
})

print(
    comparison.head(10).to_string(
        index=False
    )
)


# ============================================================
# 17. Evaluate Model - MSE and R²
# ============================================================

mse = mean_squared_error(
    y_test,
    y_pred
)

r2 = r2_score(
    y_test,
    y_pred
)

print("\n" + "=" * 60)
print("MODEL EVALUATION")
print("=" * 60)

print(f"\nMean Squared Error (MSE): {mse:,.2f}")

print(f"R² Score: {r2:.4f}")


# ============================================================
# 18. Actual vs Predicted Plot
# ============================================================

plt.figure(figsize=(10, 7))

plt.scatter(
    y_test,
    y_pred,
    alpha=0.6
)

# Perfect prediction line
min_price = min(
    y_test.min(),
    y_pred.min()
)

max_price = max(
    y_test.max(),
    y_pred.max()
)

plt.plot(
    [min_price, max_price],
    [min_price, max_price],
    linestyle="--",
    linewidth=2
)

plt.xlabel(
    "Actual SalePrice"
)

plt.ylabel(
    "Predicted SalePrice"
)

plt.title(
    "Actual vs Predicted House Prices"
)

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()


# ============================================================
# 19. Calculate Residuals
# ============================================================

residuals = y_test - y_pred

print("\n" + "=" * 60)
print("RESIDUAL ANALYSIS")
print("=" * 60)

residuals_df = pd.DataFrame({
    "Actual SalePrice": y_test.values,
    "Predicted SalePrice": y_pred,
    "Residual": residuals.values
})

print("\nFirst 10 Residuals:")

print(
    residuals_df.head(10).to_string(
        index=False
    )
)


# ============================================================
# 20. Residual Statistics
# ============================================================

print("\nResidual Statistics:")

print(
    residuals.describe()
)


# ============================================================
# 21. Residual Plot
# ============================================================

plt.figure(figsize=(10, 7))

plt.scatter(
    y_pred,
    residuals,
    alpha=0.6
)

# Zero reference line
plt.axhline(
    y=0,
    linestyle="--",
    linewidth=2
)

plt.xlabel(
    "Predicted SalePrice"
)

plt.ylabel(
    "Residuals (Actual - Predicted)"
)

plt.title(
    "Residual Plot: Linear Regression"
)

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()

plt.show()


# ============================================================
# 22. Final Interpretation
# ============================================================

print("\n" + "=" * 60)
print("INTERPRETATION")
print("=" * 60)

print("""
1. Data Loading and Exploration:
The Ames Housing dataset was successfully loaded and explored.
The dataset contains information about residential properties
and SalePrice was selected as the target variable.

2. Missing Values:
Missing values were identified and handled using appropriate
imputation methods. Numerical features were filled using the
median, while categorical features were assigned the value
'Missing'.

3. Data Preprocessing:
Numerical and categorical features were processed separately.
Categorical variables were converted into numerical form using
One-Hot Encoding.

4. Train/Test Split:
The dataset was divided into 80% training data and 20% testing
data. The training data was used to train the model, while the
testing data was used for evaluation.

5. Linear Regression:
A Linear Regression model was trained using the preprocessed
training data.

6. MSE:
Mean Squared Error measures the average squared difference
between actual and predicted house prices. Lower MSE generally
indicates smaller prediction errors.

7. R²:
R² measures how much of the variation in SalePrice is explained
by the Linear Regression model. A value closer to 1 generally
indicates a stronger fit.

8. Actual vs Predicted Plot:
The scatter plot compares actual SalePrice values with predicted
values. Points closer to the diagonal reference line represent
more accurate predictions.

9. Residual Plot:
Residuals represent the difference between actual and predicted
values. If residuals are approximately randomly distributed
around zero without a clear pattern, this supports the use of
the Linear Regression model.

10. Overall Conclusion:
The Linear Regression model provides a baseline approach for
predicting house prices from the Ames Housing dataset. The MSE,
R² score, actual-vs-predicted plot, and residual plot can be used
together to assess the model's prediction performance and
limitations.
""")


# ============================================================
# END OF LAB 1
# ============================================================

print("\n" + "=" * 60)
print("LAB 1 COMPLETED SUCCESSFULLY")
print("=" * 60)