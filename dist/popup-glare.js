// Interactive Glare Effect
(function() {
  const glare = document.getElementById('glare');
  const body = document.body;
  
  if (glare && body) {
    body.addEventListener('mousemove', function(e) {
      const rect = body.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      glare.style.left = (x - 100) + 'px';
      glare.style.top = (y - 100) + 'px';
      glare.style.opacity = '1';
    });
    
    body.addEventListener('mouseleave', function() {
      glare.style.opacity = '0';
    });
  }
})();
