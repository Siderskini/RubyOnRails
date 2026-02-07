module Api
  class FlowersController < ApplicationController
    before_action :ensure_data_loaded

    def populate
      count = FlowerImporter.import!
      render json: success_response(message: "Success!", payload: { imported: count })
    rescue StandardError => error
      render json: failed_response("Something went wrong! #{error.message}")
    end

    def index
      flowers = Flower.order(:species, :color, :gene).pluck(:species, :color, :gene)
      render json: success_response(message: "Success!", payload: { flowers: flowers })
    rescue StandardError => error
      render json: failed_response("Something went wrong! #{error.message}")
    end

    def by_color_species
      color = read_argument(:color)
      return render(json: failed_response('Missing argument "color"')) if color.blank?

      species = read_argument(:species)
      return render(json: failed_response('Missing argument "species"')) if species.blank?

      species_name = Flower.normalize_species(species)
      matches = Flower.where(species: species_name).where("LOWER(color) LIKE ?", "%#{color.downcase}%")
      flowers = matches.map { |flower| "#{flower.hex_id}\t#{flower.gene}\t#{flower.color}\t#{flower.species}" }
      render json: success_response(message: "Success!", payload: { flowers: flowers })
    rescue StandardError => error
      render json: failed_response("Something went wrong! #{error.message}")
    end

    def parent_probas
      flower_id = read_argument(:flowerid) || read_argument(:flower_id)
      return render(json: failed_response('Missing argument "flowerid"')) if flower_id.blank?

      species = read_argument(:species)
      return render(json: failed_response('Missing argument "species"')) if species.blank?

      species_name = Flower.normalize_species(species)
      flower = Flower.find_by(species: species_name, hex_id: flower_id)
      return render(json: failed_response("No flower found for the given id and species")) if flower.nil?

      parents = Genetics::ParentAnalyzer.parent_probabilities(flower)
      render json: success_response(message: "Success!", payload: { parents: parents })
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
