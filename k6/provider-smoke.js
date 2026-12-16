import http from 'k6/http';
import { sleep, check } from 'k6';

export const options = {
  scenarios: {
    target_1001_requests: {
      executor: 'per-vu-iterations',
      vus: 10,
      iterations: 101,
      maxDuration: '2m',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<200'],
  },
  insecureSkipTLSVerify: true, // <-- вот тут!
};

const API = __ENV.API;
const KEY = __ENV.API_KEY;

const httpParams = {
  headers: { 
    'x-api-key': KEY 
  },
  insecureSkipTLSVerify: true,
  timeout: '30s'
};

export default function () {
  const url = `${API}/v1/provider?email=ivan@gmail.com`;
  const res = http.get(url, httpParams);
  
  check(res, { 
    '200 OK': r => r.status === 200,
    'response time OK': r => r.timings.duration < 1000
  });
  
  sleep(0.1); // Уменьшаем sleep для большего количества запросов
}