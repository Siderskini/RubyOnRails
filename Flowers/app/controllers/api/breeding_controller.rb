module Api
  class BreedingController < ApplicationController
    before_action :ensure_data_loaded

    def child
      gene1 = read_argument(:gene1)
      return render(json: failed_response('Missing argument "gene1"')) if gene1.blank?

      gene2 = read_argument(:gene2)
      return render(json: failed_response('Missing argument "gene2"')) if gene2.blank?

      species = read_argument(:species)
      return render(json: failed_response('Missing argument "species"')) if species.blank?

      child = Genetics::Breeder.child_from_genes(gene1: gene1, gene2: gene2, species: species)
      return render(json: failed_response("Could not determine child from given genes/species")) if child.nil?

      render json: success_response(message: "Success!", payload: { child: [ child.species, child.color, child.gene ] })
    rescue StandardError => error
      render json: failed_response("Something went wrong! #{error.message}")
    end

    private

    def ensure_data_loaded
      FlowerImporter.import! if Flower.count.zero?
    end

    def success_response(message:, payload: {})
      {
        execution: {
          status: "SUCCESS",
          message: message
        }.merge(payload)
      }
    end

    def failed_response(message)
      {
        execution: {
          status: "FAILED",
          message: message
        }
      }
    end

    def read_argument(name)
      params[name].presence || request.headers[name.to_s].presence || request.headers["HTTP_#{name.to_s.upcase.tr('-', '_')}"].presence
    end
  end
end
