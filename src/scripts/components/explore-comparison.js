export function initExploreComparison() {
  const comparisons = document.querySelectorAll('.explore-comparison');

  comparisons.forEach((comparison) => {
    const range = comparison.querySelector('.explore-comparison__range');
    if (!range) return;

    const render = () => {
      comparison.style.setProperty('--comparison-position', `${range.value}%`);
    };

    range.addEventListener('input', render);
    render();
  });
}
