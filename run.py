import subprocess
import sys

def main():
    print("Initializing Flask server environment...")
    try:
        # Launching Flask app
        from app import app
        print("Starting BigQuery Release Hub on http://127.0.0.1:5000")
        app.run(debug=True, port=5000)
    except ImportError:
        print("Dependencies not met. Installing requirements from requirements.txt...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        from app import app
        print("Starting BigQuery Release Hub on http://127.0.0.1:5000")
        app.run(debug=True, port=5000)

if __name__ == "__main__":
    main()
