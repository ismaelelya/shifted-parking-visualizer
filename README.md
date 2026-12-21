# Shifted Parking Function Visualizer

[Open the live visualizer](https://ismaelelya.github.io/shifted-parking-visualizer/)

An interactive companion to the MAT9351 report on parking functions and Stanley’s shiftification. Explore classical parking, the ordinary and shifted symmetric-function expansions, Hamaker and Kim’s odd shifted triples, and Schröder paths.

## Run the visualizer locally

Clone the repository or download and extract it using **Code → Download ZIP** on GitHub.

```sh
git clone https://github.com/ismaelelya/shifted-parking-visualizer.git
cd shifted-parking-visualizer
```

Open `index.html` in a browser. On macOS, run `open index.html` from the repository folder. Keep the accompanying files and folders together. The visualizer uses static HTML, CSS, and JavaScript and runs offline with no installation or build step.

You can also serve it locally with Python 3:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) and press **Ctrl+C** in the terminal to stop the server.

## Use the visualizer

- **Parking model** — Load a preference sequence and step through the cars’ arrivals.
- **Ordinary PF** — Choose (n) from 1 to 15 to see the fixed-point and orbit tables, then the power-sum and complete homogeneous expansions.
- **Shifted SH** — Compare the odd power-sum, strict Schur P, and odd-product bases.
- **Odd shifted triples** — Change the car signs and matching to see which triples are valid.
- **Schröder paths** — Draw or animate paths with north, east, and diagonal steps.

## Report and notebook

- [Final report](reports/final-report.pdf)
- [Executed Jupyter notebook](downloads/shifted_parking.ipynb)

GitHub displays the notebook with its saved outputs. To rerun the calculations, open `downloads/shifted_parking.ipynb` in Jupyter, choose the **SageMath** kernel, and select **Restart Kernel and Run All Cells**. The notebook was executed with SageMath 10.8 and includes its own function definitions. The visualizer itself runs independently of the notebook.
