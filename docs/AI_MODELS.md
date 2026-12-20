# Browser model candidates

Hub model cards and ONNX file trees consulted 2026-12-19. Byte totals below cover the selected files only. Tokenizer, processor, configuration, and WASM are additional.

| Candidate | License | Static ONNX weights | Tasks and browser status |
| --- | --- | --- | --- |
| [SmolVLM-256M-Instruct](https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct/tree/d039ab0d4b9311b617e8ffec1d06c8464364aeb3/onnx) | Apache-2.0 | 178,733,712 bytes for q4 decoder/vision, q8 embeddings | Open image-to-text and multiple label suggestions. Chrome WebGPU/WASM probe verified |
| [SmolVLM-500M-Instruct](https://huggingface.co/HuggingFaceTB/SmolVLM-500M-Instruct/tree/753c1752602b5e739af7a7fa6947a635051897a3/onnx) | Apache-2.0 | 343,162,591 bytes for equivalent quantization | Same SmolVLM architecture support. Food accuracy, WebGPU/WASM runtime and mobile memory unmeasured |
| [Florence-2-base-ft](https://huggingface.co/onnx-community/Florence-2-base-ft) | MIT | 215,079,543 bytes for q4 merged decoder, vision and text encoder, q8 embeddings | Transformers.js task prompts for captions and localization. Unmeasured on food and mobile |

The 256M model has the lowest weight payload of these configurations. All candidates require working memory for intermediate tensors and execution sessions in addition to cached storage. Payload size is not peak RAM. WebGPU and WASM require compatible kernels and sufficient device resources. No measured latency, quality advantage, memory footprint or mobile support is claimed for the untested candidates.
