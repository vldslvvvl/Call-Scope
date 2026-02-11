import { useEffect, useRef } from 'react';
// import * as echarts from 'echarts'; // Removed: echarts uninstalled (unused dependency)

interface ChartProps {
  title: string;
  data: {
    xAxis: string[];
    series: {
      name: string;
      data: number[];
      type: 'bar' | 'line' | 'pie';
    }[];
  };
  className?: string;
}

const Chart = ({ title, data, className = '' }: ChartProps) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.init(chartRef.current);
      
      const option = {
        title: {
          text: title
        },
        tooltip: {},
        xAxis: {
          data: data.xAxis
        },
        yAxis: {},
        series: data.series
      };

      chart.setOption(option);
      
      // Обработка изменения размеров окна
      const handleResize = () => {
        chart.resize();
      };
      window.addEventListener('resize', handleResize);

      // Очистка при размонтировании
      return () => {
        chart.dispose();
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [title, data]);

  return (
    <div className={`w-full ${className}`}>
      <div ref={chartRef} className="w-full h-80" />
    </div>
  );
};

export default Chart; 