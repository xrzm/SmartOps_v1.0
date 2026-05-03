import { Toaster } from "react-hot-toast";
import Layout from "./components/Layout";

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#1e293b",
            color: "#e2e8f0",
            border: "1px solid #334155",
          },
        }}
      />
      <Layout />
    </>
  );
}
